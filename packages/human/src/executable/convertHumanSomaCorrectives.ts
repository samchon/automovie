/**
 * Generate the pose corrective network from NVIDIA's SOMA-X checkpoint.
 *
 * Run
 * `pnpm exec ttsx --no-plugins --noCheck src/executable/convertHumanSomaCorrectives.ts --write`
 * from packages/human. Without `--write` it only reports the counts. The inputs
 * stay in memory and their pins must match before writing. The masks multiply
 * the weights, as `soma/correctives_model.py` `CorrectivesMLP.forward` does
 * before each pass.
 */
import { writeFileSync } from "node:fs";

import type { IHumanBodyCorrectiveSource } from "../internal/body-correctives/IHumanBodyCorrectiveSource";
import { decodeHumanBodyCorrectiveSource } from "../internal/body-correctives/decodeHumanBodyCorrectiveSource";
import { HUMAN_SOMA_REVISION } from "./HUMAN_SOMA_REVISION";
import type { IHumanSomaRig } from "./IHumanSomaRig";
import type { ITorchTensor } from "./ITorchTensor";
import { encodeHumanTableBytes } from "./encodeHumanTableBytes";
import { encodeHumanTableHalf } from "./encodeHumanTableHalf";
import { fetchHumanSomaAsset } from "./fetchHumanSomaAsset";
import { readHumanSomaRig } from "./readHumanSomaRig";
import { readTorchCheckpoint } from "./readTorchCheckpoint";
import { turnHumanSomaAxes } from "./turnHumanSomaAxes";

async function main(): Promise<void> {
  const saved = readTorchCheckpoint(
    await fetchHumanSomaAsset(
      "correctives_model.pt",
      "95d61f4b35cfc287b2288c67349aa2128b710680e8fea333b04c42c95b98af31",
    ),
  ) as Map<string, unknown>;
  const rig: IHumanSomaRig = readHumanSomaRig(
    (
      await fetchHumanSomaAsset(
        "SOMA_template_rig.usda",
        "a952cb7bdf4ccd801e355d53122d395b985b69d0d9181439edad5081bb171856",
      )
    ).toString("utf8"),
  );
  if (saved.get("use_tanh") !== false)
    throw new Error("The SOMA checkpoint's hidden units saturate.");
  const bindpose = saved.get("bindpose") as ITorchTensor;
  const W1 = saved.get("W1") as ITorchTensor;
  const W2 = saved.get("W2") as ITorchTensor;
  const M1 = saved.get("M1_mask") as ITorchTensor;
  const M2 = saved.get("M2_mask") as ITorchTensor;
  const width: number = saved.get("C_max") as number;

  // The network reads the rig without its twist joints.
  const joints: number[] = rig.joints.flatMap(
    (joint: IHumanSomaRig.IJoint, i: number): number[] =>
      /Twist\d$/u.test(joint.name) ? [] : [i],
  );
  const count: number = bindpose.shape[0]!;
  if (joints.length !== count)
    throw new Error(`The rig has ${joints.length} joints for ${count} inputs.`);
  let drift: number = 0;
  joints.forEach((at: number, j: number): void => {
    const joint: IHumanSomaRig.IJoint = rig.joints[at]!;
    const local: number[] =
      joint.parent < 0
        ? joint.rotation
        : turnBack(rig.joints[joint.parent]!.rotation, joint.rotation);
    local.forEach((x: number, k: number): void => {
      drift = Math.max(drift, Math.abs(x - bindpose.values[9 * j + k]!));
    });
  });
  if (drift > 1e-6)
    throw new Error(`The network's bind rotations leave the rig's by ${drift}.`);

  const vertices: number = M2.shape[1]!;
  if (3 * vertices !== rig.points.length)
    throw new Error("The network and the rig differ in vertices.");
  const reads: Float64Array = new Float64Array(count * count);
  M1.values.forEach((x: number, k: number): void => {
    reads[M1.indices![0]![k]! * count + M1.indices![1]![k]!] = x;
  });
  const reaches: Float64Array = new Float64Array(count * vertices);
  M2.values.forEach((x: number, k: number): void => {
    reaches[M2.indices![0]![k]! * vertices + M2.indices![1]![k]!] = x;
  });
  // Each unit's inputs and displacements, without what a mask removes.
  const hidden: Map<number, number>[] = Array.from(
    { length: count * width },
    (): Map<number, number> => new Map(),
  );
  W1.values.forEach((x: number, k: number): void => {
    const row: number = W1.indices![0]![k]!;
    const unit: number = W1.indices![1]![k]!;
    const weight: number =
      x * reads[Math.floor(row / 6) * count + Math.floor(unit / width)]!;
    if (weight !== 0) hidden[unit]!.set(row, weight);
  });
  const moves: Map<number, number[]>[] = hidden.map(
    (): Map<number, number[]> => new Map(),
  );
  W2.values.forEach((x: number, k: number): void => {
    const unit: number = W2.indices![0]![k]!;
    const column: number = W2.indices![1]![k]!;
    const vertex: number = Math.floor(column / 3);
    const size: number =
      x * reaches[Math.floor(unit / width) * vertices + vertex]!;
    if (size === 0) return;
    const move: number[] = moves[unit]!.get(vertex) ?? [0, 0, 0];
    move[column % 3] = size;
    moves[unit]!.set(vertex, move);
  });

  const live: number[] = [...hidden.keys()].filter(
    (unit: number): boolean => hidden[unit]!.size > 0 && moves[unit]!.size > 0,
  );
  const inputs: number[] = [
    ...new Set(
      live.flatMap((unit: number): number[] =>
        [...hidden[unit]!.keys()].map((row: number): number =>
          Math.floor(row / 6),
        ),
      ),
    ),
  ].sort((a: number, b: number): number => a - b);
  const owners: number[] = [
    ...new Set(live.map((unit: number): number => Math.floor(unit / width))),
  ];
  const reach: number[][] = owners.map((owner: number): number[] =>
    [
      ...new Set(
        live.flatMap((unit: number): number[] =>
          Math.floor(unit / width) === owner ? [...moves[unit]!.keys()] : [],
        ),
      ),
    ].sort((a: number, b: number): number => a - b),
  );
  const hiddenStarts: number[] = [0];
  const hiddenInputs: number[] = [];
  const hiddenWeights: number[] = [];
  const groups: number[] = [];
  const present: number[] = [];
  const displacements: number[] = [];
  let bit: number = 0;
  for (const unit of live) {
    const rows: [number, number][] = [...hidden[unit]!].sort(
      ([a]: [number, number], [b]: [number, number]): number => a - b,
    );
    for (const [row, weight] of rows) {
      hiddenInputs.push(6 * inputs.indexOf(Math.floor(row / 6)) + (row % 6));
      hiddenWeights.push(weight);
    }
    hiddenStarts.push(hiddenInputs.length);
    const group: number = owners.indexOf(Math.floor(unit / width));
    groups.push(group);
    for (const vertex of reach[group]!) {
      if (bit % 8 === 0) present.push(0);
      const move: number[] | undefined = moves[unit]!.get(vertex);
      if (move !== undefined) {
        present[bit >> 3] = present[bit >> 3]! | (1 << (bit & 7));
        for (const x of turnHumanSomaAxes(move[0]!, move[1]!, move[2]!))
          displacements.push(x);
      }
      ++bit;
    }
  }
  const reachStarts: number[] = [0];
  for (const group of reach) reachStarts.push(reachStarts.at(-1)! + group.length);
  const data: IHumanBodyCorrectiveSource = {
    inputs: inputs.map((joint: number): number => joints[joint]!),
    hiddenStarts: encodeHumanTableBytes(new Uint32Array(hiddenStarts)),
    hiddenInputs: encodeHumanTableBytes(new Uint16Array(hiddenInputs)),
    hiddenWeights: encodeHumanTableBytes(new Float32Array(hiddenWeights)),
    groups: encodeHumanTableBytes(new Uint8Array(groups)),
    reachStarts: encodeHumanTableBytes(new Uint32Array(reachStarts)),
    reach: encodeHumanTableBytes(new Uint16Array(reach.flat())),
    present: encodeHumanTableBytes(new Uint8Array(present)),
    displacements: encodeHumanTableBytes(
      new Uint16Array(displacements.map(encodeHumanTableHalf)),
    ),
  };
  const module: string = [
    'import type { IHumanBodyCorrectiveSource } from "./IHumanBodyCorrectiveSource";',
    "",
    "/**",
    " * NVIDIA SOMA-X, assets/correctives_model.pt, with its masks applied.",
    ` * Apache-2.0, revision ${HUMAN_SOMA_REVISION}.`,
    " * Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. See NOTICE.",
    " * Generated by src/executable/convertHumanSomaCorrectives.ts.",
    " */",
    `export const HUMAN_BODY_CORRECTIVES_SOMA: IHumanBodyCorrectiveSource = ${JSON.stringify(data, null, 2)};`,
    "",
  ].join("\n");
  if (process.argv.includes("--write"))
    writeFileSync(
      "src/internal/body-correctives/HUMAN_BODY_CORRECTIVES_SOMA.ts",
      module,
    );
  console.log(
    `${live.length} of ${hidden.length} units move vertices and read ${inputs.length} joints: ${hiddenWeights.length} hidden weights, ${displacements.length / 3} displacements of ${new Set(reach.flat()).size} vertices, ${Buffer.byteLength(module)} module bytes`,
  );

  // What half precision costs, as the decoder reads the table back.
  const { output } = decodeHumanBodyCorrectiveSource(data);
  let largest: number = 0;
  let error: number = 0;
  displacements.forEach((x: number, k: number): void => {
    largest = Math.max(largest, Math.abs(x));
    error = Math.max(error, Math.abs(x - 100 * output.values[k]!));
  });
  console.log(
    `displacements reach ${largest} cm per unit of activation and round by at most ${error} cm`,
  );
}

/** `transpose(a) * b` of two 3 x 3 matrices by rows. */
function turnBack(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = [];
  for (let row: number = 0; row < 3; ++row)
    for (let column: number = 0; column < 3; ++column)
      out.push(
        a[row]! * b[column]! +
          a[3 + row]! * b[3 + column]! +
          a[6 + row]! * b[6 + column]!,
      );
  return out;
}

void main();

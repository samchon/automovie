/**
 * Generate the pose corrective network from NVIDIA's SOMA-X checkpoint.
 *
 * Run `node src/executable/convertHumanSomaCorrectives.ts --write` from
 * packages/human. Without `--write` it only reports the counts. The input
 * stays in memory and its pin must match before writing.
 */
import { createHash } from "node:crypto";

import type { ITorchTensor } from "./ITorchTensor";
import { readTorchCheckpoint } from "./readTorchCheckpoint";

const REVISION: string = "01ab5b5c0876058bd27d34b1607d74b2e55e0cf4";
const MODEL: string = `https://media.githubusercontent.com/media/NVlabs/SOMA-X/${REVISION}/assets/correctives_model.pt`;
const SHA: string =
  "95d61f4b35cfc287b2288c67349aa2128b710680e8fea333b04c42c95b98af31";

async function main(): Promise<void> {
  const response: Response = await fetch(MODEL);
  if (!response.ok)
    throw new Error(`The SOMA checkpoint returned ${response.status}`);
  const bytes: Buffer = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== SHA)
    throw new Error("Unexpected SOMA checkpoint bytes.");
  const saved = readTorchCheckpoint(bytes) as Map<string, unknown>;
  for (const [name, value] of saved) {
    const tensor = value as ITorchTensor | null;
    if (tensor !== null && typeof tensor === "object" && "shape" in tensor) {
      let largest: number = 0;
      for (const x of tensor.values) largest = Math.max(largest, Math.abs(x));
      console.log(
        `${name}: [${tensor.shape.join(", ")}], ${tensor.values.length} stored, largest ${largest}`,
      );
    } else console.log(`${name}:`, value);
  }

  const joints: number = (saved.get("bindpose") as ITorchTensor).shape[0]!;
  const units: number = saved.get("C_max") as number;
  const mask1: Set<number> = new Set();
  const first = saved.get("M1_mask") as ITorchTensor | undefined;
  first?.values.forEach((x: number, k: number): void => {
    if (x !== 0) mask1.add(first.indices![0]![k]! * joints + first.indices![1]![k]!);
  });
  const second = saved.get("M2_mask") as ITorchTensor | undefined;
  const vertices: number = second!.shape[1]!;
  const mask2: Float64Array = new Float64Array(joints * vertices);
  second!.values.forEach((x: number, k: number): void => {
    mask2[second!.indices![0]![k]! * vertices + second!.indices![1]![k]!] = x;
  });
  const W1 = saved.get("W1") as ITorchTensor;
  const W2 = saved.get("W2") as ITorchTensor;
  let used1: number = 0;
  W1.values.forEach((_: number, k: number): void => {
    const from: number = Math.floor(W1.indices![0]![k]! / 6);
    const to: number = Math.floor(W1.indices![1]![k]! / units);
    if (first === undefined || mask1.has(from * joints + to)) ++used1;
  });
  const live: Set<number> = new Set();
  const perJoint: number[] = new Array<number>(joints).fill(0);
  const above: number[] = [0, 0, 0, 0, 0];
  W2.values.forEach((x: number, k: number): void => {
    const unit: number = W2.indices![0]![k]!;
    const joint: number = Math.floor(unit / units);
    const vertex: number = Math.floor(W2.indices![1]![k]! / 3);
    const value: number = Math.abs(x * mask2[joint * vertices + vertex]!);
    if (value === 0) return;
    live.add(unit);
    perJoint[joint] = perJoint[joint]! + 1;
    [0, 1e-4, 1e-3, 1e-2, 1e-1].forEach((limit: number, i: number): void => {
      if (value > limit) above[i] = above[i]! + 1;
    });
  });
  console.log(
    `${used1} first weights pass the mask, ${live.size} of ${joints * units} units move a vertex`,
  );
  console.log("second weights above 0, 1e-4, 1e-3, 1e-2, 1e-1 cm:", above);
  console.log("second weights per joint:", perJoint.join(" "));
  for (let to: number = 0; to < joints; ++to)
    if (perJoint[to] !== 0)
      console.log(
        `joint ${to} reads`,
        Array.from({ length: joints }, (_, from: number): number => from)
          .filter((from: number): boolean => mask1.has(from * joints + to))
          .join(" "),
      );
}

void main();

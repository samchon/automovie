import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { encodeHumanTableHalf } from "../../executable/encodeHumanTableHalf";
import { HUMAN_BODY_WEIGHTS_SOMA } from "../body-weights/HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "./HUMAN_BODY_CORRECTIVES_SOMA";
import type { IHumanBodyCorrectiveSource } from "./IHumanBodyCorrectiveSource";
import type { IHumanBodyCorrectiveTemplate } from "./IHumanBodyCorrectiveTemplate";
import { decodeHumanBodyCorrectiveSource } from "./decodeHumanBodyCorrectiveSource";
import { readHumanBodyCorrectiveTemplate } from "./readHumanBodyCorrectiveTemplate";

function encode(values: ArrayBufferView): string {
  return Buffer.from(
    values.buffer,
    values.byteOffset,
    values.byteLength,
  ).toString("base64");
}

/** Three units in two groups, whose reaches are vertices 2, 5 and 7, and 1. */
function source(): IHumanBodyCorrectiveSource {
  return {
    inputs: [0],
    hiddenStarts: encode(Uint32Array.of(0, 2, 3, 4)),
    hiddenInputs: encode(Uint16Array.of(0, 5, 3, 1)),
    hiddenWeights: encode(Float32Array.of(0.5, -1.25, 3, 0.125)),
    groups: encode(Uint8Array.of(0, 1, 0)),
    reachStarts: encode(Uint32Array.of(0, 3, 4)),
    reach: encode(Uint16Array.of(2, 5, 7, 1)),
    // Unit 0 moves vertices 2 and 7, unit 1 vertex 1, unit 2 vertex 5.
    present: encode(Uint8Array.of(0b0101101)),
    displacements: encode(
      Uint16Array.from(
        [1, 2, 3, 4, 5, 6, -7, 8, -9, 10, 0.5, 12],
        encodeHumanTableHalf,
      ),
    ),
  };
}

test("a unit moves the marked vertices of its group's reach, in metres", (): void => {
  const { hidden, output } = decodeHumanBodyCorrectiveSource(source());
  assert.deepEqual([...hidden.starts], [0, 2, 3, 4]);
  assert.deepEqual([...hidden.columns], [0, 5, 3, 1]);
  assert.deepEqual([...hidden.values], [0.5, -1.25, 3, 0.125]);
  assert.deepEqual([...output.starts], [0, 6, 9, 12]);
  assert.deepEqual(
    [...output.columns],
    [6, 7, 8, 21, 22, 23, 3, 4, 5, 15, 16, 17],
  );
  assert.deepEqual(
    [...output.values],
    [1, 2, 3, 4, 5, 6, -7, 8, -9, 10, 0.5, 12].map((x: number): number =>
      Math.fround(x / 100),
    ),
  );
});

test("displacements that do not match the marks are refused", (): void => {
  for (const present of [0b0100101, 0b1111111])
    assert.throws(
      (): unknown =>
        decodeHumanBodyCorrectiveSource({
          ...source(),
          present: encode(Uint8Array.of(present)),
        }),
      /differ in count/u,
    );
});

test("the source's network reads and moves only its own template", (): void => {
  const { joints, folds, rows, indices, network }: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  function check(
    { starts, columns, values }: IAutoMovieMeshSkinCorrectives.IRows,
    count: number,
    width: number,
  ): void {
    assert.equal(starts.length, count + 1);
    assert.equal(starts[0], 0);
    assert.equal(starts[count], columns.length);
    assert.equal(values.length, columns.length);
    for (let i: number = 0; i < count; ++i) assert.ok(starts[i]! <= starts[i + 1]!);
    assert.ok(columns.every((column: number): boolean => column < width));
    assert.ok(values.every(Number.isFinite));
  }
  const units: number = network.hidden.starts.length - 1;
  check(network.hidden, units, 6 * HUMAN_BODY_CORRECTIVES_SOMA.inputs.length);
  check(network.output, units, 3 * network.vertices);
  check(network.blend, network.vertices, joints.length);
  assert.ok(indices.every((v: number): boolean => v < network.vertices));

  // Twist joints fold into the segment they divide, parents still first.
  const stored: readonly IHumanBodyWeightSource.IJoint[] =
    HUMAN_BODY_WEIGHTS_SOMA.joints;
  joints.forEach(({ carrier, parent }, j: number): void => {
    assert.ok(parent < j);
    assert.doesNotMatch(carrier, /Twist/u);
  });
  stored.forEach(({ carrier }, i: number): void => {
    assert.equal(joints[folds[i]!]!.carrier, carrier.replace(/Twist\d$/u, ""));
  });
  // Folding moves weight between joints and loses none.
  const sums: number[] = Array.from(
    { length: network.vertices },
    (_: unknown, v: number): number =>
      rows.weights
        .subarray(rows.starts[v]!, rows.starts[v + 1]!)
        .reduce((sum: number, x: number): number => sum + x, 0),
  );
  assert.ok(sums.every((sum: number): boolean => Math.abs(sum - 1) < 1e-2));
});

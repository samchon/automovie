import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveCenterOfMassMean } from "./prepareResolveCenterOfMassMean";

const segment = (bone: "hips" | "spine", mass: number) => ({
  bone,
  mass,
  point: { x: 0, y: 0, z: 0 },
  inertia: { x: 0, y: 0, z: 0 },
  axes: { x: 0, y: 0, z: 0, w: 1 },
});

describe("prepareResolveCenterOfMassMean", (): void => {
  test("is the mass-weighted mean of the read points over the total mass", (): void => {
    const mean = prepareResolveCenterOfMassMean({ mass: 3, segments: [segment("hips", 1), segment("spine", 2)] });
    const at = [
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 1.5, z: -3 },
    ];
    assert.deepEqual(
      mean((_s, i: number) => at[i]!),
      { x: 2, y: 1, z: -2 },
    );
  });

  test("reads each segment once, in order, with its index", (): void => {
    const mean = prepareResolveCenterOfMassMean({ mass: 2, segments: [segment("hips", 1), segment("spine", 1)] });
    const read: string[] = [];
    mean((s, i: number) => {
      read.push(`${s.bone}@${i}`);
      return { x: 0, y: 0, z: 0 };
    });
    assert.deepEqual(read, ["hips@0", "spine@1"]);
  });
});

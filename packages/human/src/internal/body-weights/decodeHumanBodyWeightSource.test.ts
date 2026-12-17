import { it } from "vitest";

import { HUMAN_BODY_WEIGHTS_SOMA } from "./HUMAN_BODY_WEIGHTS_SOMA";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";

it("probe", () => {
  const { positions, indices } = decodeHumanBodyWeightSource(
    HUMAN_BODY_WEIGHTS_SOMA,
  );
  const counts = { zero: 0, near: 0, right: 0, left: 0 };
  let smallest: number = Infinity;
  for (let i: number = 2; i < positions.length; i += 3) {
    const z: number = positions[i]!;
    if (z === 0) ++counts.zero;
    else if (Math.abs(z) < 1e-5) ++counts.near;
    else {
      smallest = Math.min(smallest, Math.abs(z));
      if (z > 0) ++counts.right;
      else ++counts.left;
    }
  }
  const faces = { right: 0, left: 0, crossing: 0 };
  for (let i: number = 0; i < indices.length; i += 3) {
    const z: number[] = [0, 1, 2].map(
      (k: number): number => positions[3 * indices[i + k]! + 2]!,
    );
    if (z.every((x: number): boolean => x > -1e-5)) ++faces.right;
    else if (z.every((x: number): boolean => x < 1e-5)) ++faces.left;
    else ++faces.crossing;
  }
  throw new Error(JSON.stringify({ counts, smallest, faces }));
});

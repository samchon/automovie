import type { IAutoMovieSubjectBox, IAutoMovieTransform } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nodeSubjectBox } from "./nodeSubjectBox";

function place(x: number, y: number, z: number, turned: boolean): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: turned
      ? { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }
      : { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function close(actual: IAutoMovieSubjectBox, expected: IAutoMovieSubjectBox): boolean {
  return vclose(actual.min, expected.min, 1e-12) && vclose(actual.max, expected.max, 1e-12);
}

describe("nodeSubjectBox", (): void => {
  test("a heights-only extent is a segment at the node", (): void => {
    const box: IAutoMovieSubjectBox = nodeSubjectBox(place(2, 0.5, -3, false), {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: 1.8, z: 0 },
    });
    assert.equal(close(box, { min: { x: 2, y: 0.5, z: -3 }, max: { x: 2, y: 2.3, z: -3 } }), true);
  });

  test("a quarter-turned box is bounded by its placed corners", (): void => {
    // A +90 degree yaw maps local (x, z) to (z, -x): x in [0, 2], z in [-1, 1]
    // become x in [-1, 1] and z in [-2, 0] before the translation by 10 on x.
    const box: IAutoMovieSubjectBox = nodeSubjectBox(place(10, 0, 0, true), {
      min: { x: 0, y: 0, z: -1 },
      max: { x: 2, y: 1, z: 1 },
    });
    assert.equal(close(box, { min: { x: 9, y: 0, z: -2 }, max: { x: 11, y: 1, z: 0 } }), true);
  });
});

import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { towingAxle } from "./towingAxle";

function knob(
  id: string,
  translation: IAutoMovieVector3,
  turn: 1 | -1,
): IAutoMovieAffordance {
  return {
    id,
    kind: "knob",
    frame: {
      translation,
      rotation: { x: 0, y: 0, z: turn * Math.SQRT1_2, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
}

describe("towing axle", (): void => {
  test("uses the actual centre of two opposing spin contacts", (): void => {
    const left = knob("left", { x: 5, y: 0.5, z: -2 }, 1);
    const right = knob("right", { x: 1, y: 0.5, z: -2 }, -1);
    const expected: IAutoMovieVector3 = { x: 3, y: 0.5, z: -2 };
    const first: IAutoMovieVector3 = towingAxle(left, right);
    assert.deepEqual(first, expected);
    first.x = 9;
    assert.deepEqual(towingAxle(right, left), expected);
    assert.equal(left.frame.translation.x, 5);
    assert.equal(right.frame.translation.x, 1);
  });

  test("refuses centres without clearance, a shared axis, or spin contacts", (): void => {
    const left = knob("left", { x: 5, y: 0.5, z: -2 }, 1);
    const right = knob("right", { x: 1, y: 0.5, z: -2 }, -1);
    assert.throws(
      () => towingAxle(left, knob("floor", { x: 1, y: 0, z: -2 }, -1)),
      /positive ground clearance/,
    );
    assert.throws(
      () => towingAxle(left, knob("offset", { x: 1, y: 0.5, z: -1 }, -1)),
      /share one transverse axle/,
    );
    assert.throws(() => towingAxle(left, left), /share one transverse axle/);
    assert.throws(
      () => towingAxle(left, { ...right, kind: "handle" }),
      /rotate about the transverse axle/,
    );
    assert.throws(
      () =>
        towingAxle(left, {
          ...right,
          frame: {
            ...right.frame,
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        }),
      /rotate about the transverse axle/,
    );
  });
});

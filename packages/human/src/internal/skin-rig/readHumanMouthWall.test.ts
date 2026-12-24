import type { AutoMovieVector3Tuple, IAutoMovieHumanToothPlacement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readHumanMouthWall } from "./readHumanMouthWall";

const ROUNDING: number = 1e-12;

function tooth(
  jaw: "upper" | "lower", kind: "incisor" | "molar", neck: AutoMovieVector3Tuple, lean: number = 0,
): IAutoMovieHumanToothPlacement {
  return {
    name: `${jaw}.right.${kind}`, jaw, neck,
    crown: { name: kind, kind, width: 6, depth: 4, height: 10, neck: 4 },
    axis: [lean, (jaw === "lower" ? 1 : -1) * Math.sqrt(1 - lean * lean), 0], along: [0, 0, 1], out: [1, 0, 0],
  } as IAutoMovieHumanToothPlacement;
}

const MOUTH: Parameters<typeof readHumanMouthWall>[0] = {
  teeth: [
    tooth("lower", "incisor", [50, 90, 3], 0.1), tooth("lower", "molar", [20, 91, 20]),
    tooth("upper", "incisor", [52, 111, 3]), tooth("upper", "molar", [20, 110, 20]),
  ],
  stomion: 100, slit: 0.5, front: 60, width: 25, upper: 8, lower: 10,
  vermilion: {
    lower: [[58, 97, -25], [66, 90, 0], [58, 97, 25]],
    upper: [[58, 103, -25], [68, 108, 0], [58, 103, 25]],
  },
};

describe("readHumanMouthWall", (): void => {
  const lower = readHumanMouthWall(MOUTH, "lower");
  const upper = readHumanMouthWall(MOUTH, "upper");

  test("rises straight from both faces of an incisor to its edge", (): void => {
    // The edge stands one ahead of the neck's middle, which leans by a tenth of ten.
    const rise: number = 10 * Math.sqrt(0.99);
    for (const [x, share] of [[48, 0], [49.5, 0.5], [51, 1], [51.5, 0.5]] as const)
      assert.ok(Math.abs(lower(x, 3)! - (90 + share * rise)) <= ROUNDING, `at ${x}`);
    assert.equal(lower(47.9, 3), null);
    assert.equal(lower(50.2, 6.1), null);
  });

  test("is level across a molar", (): void => {
    for (const [x, z] of [[18, 17], [20, 20], [22, 23]] as const) {
      assert.equal(lower(x, z), 101);
      assert.equal(upper(x, z), 100);
    }
    assert.equal(lower(20, 16.9), null);
  });

  test("keeps each lip level to the contact line and falls on an ellipse to its border", (): void => {
    assert.equal(lower(60, 0), 99.5);
    assert.equal(upper(60, 0), 100.5);
    // From 60 to 66 and from 60 to 68, at six tenths of the way a drop of a fifth.
    assert.ok(Math.abs(lower(63.6, 0)! - (90 + 0.8 * 9.5)) <= ROUNDING);
    assert.ok(Math.abs(upper(64.8, 0)! - (108 - 0.8 * 7.5)) <= ROUNDING);
    assert.equal(lower(66.1, 0), null);
    // The inner side lies 13.5 behind the border.
    assert.equal(lower(52.4, 0), null);
    assert.equal(lower(53, 0), 99.5);
    assert.equal(lower(57, 26), null);
  });

  test("reads the nearer of a crown and the lip where both stand", (): void => {
    // The upper incisor hangs to 101 at x = 52 and the lip begins at 54.5.
    assert.equal(upper(52, 3), 101);
    const both = readHumanMouthWall({ ...MOUTH, teeth: [tooth("upper", "molar", [58, 108, 0])] }, "upper");
    assert.equal(both(58, 0), 98);
    assert.equal(both(61.9, 3.1), upper(61.9, 3.1));
  });

  test("ends the lip on its contact line where the surface names no border", (): void => {
    const bare = readHumanMouthWall({ ...MOUTH, vermilion: undefined }, "lower");
    assert.equal(bare(60, 0), 99.5);
    assert.equal(bare(60.1, 0), null);
  });
});

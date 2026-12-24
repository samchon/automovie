import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { placeHumanTestHand } from "../../test/hand/placeHumanTestHand";
import type { IHumanHandBones } from "../IHumanHandBones";
import { humanHandBonesSided } from "./humanHandBonesSided";

describe("humanHandBonesSided", () => {
  const left: IHumanHandBones.IOutput = placeHumanTestHand(
    [12, 840, 230],
    { length: 190, palm: 108, breadth: 95, thumb: 60 },
    "male",
  );

  test("reflects every joint across the median plane", () => {
    const right: IHumanHandBones.IOutput = humanHandBonesSided(left, -1);
    const mirror = (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], p[1], -p[2]];
    assert.deepEqual(right.fingers.Ring.centres, left.fingers.Ring.centres.map(mirror));
    assert.deepEqual(right.thumb.centres, left.thumb.centres.map(mirror));
  });

  test("returns the original hand when reflected twice", () => {
    assert.deepEqual(humanHandBonesSided(humanHandBonesSided(left, -1), -1), left);
  });
});

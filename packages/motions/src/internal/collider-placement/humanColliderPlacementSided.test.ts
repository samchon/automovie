import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { humanColliderPlacementMirrored } from "./humanColliderPlacementMirrored";
import { humanColliderPlacementSided } from "./humanColliderPlacementSided";

let body: IAutoMovieMotionHumanBody;
let neutral: IAutoMovieMotionHumanColliders.INeutral;
before(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
  neutral = humanColliderPlacementSided(body);
});

/** The placed segment of a bone. */
function segment(bone: string): IAutoMovieMotionHumanColliders.ISegment {
  const found: IAutoMovieMotionHumanColliders.ISegment | undefined = neutral.segments.find(
    (candidate: IAutoMovieMotionHumanColliders.ISegment): boolean => candidate.bone === bone,
  );
  assert.ok(found !== undefined, `${bone} unplaced`);
  return found;
}

test("places each left segment as the mirror of its right twin", () => {
  for (const side of ["Hand", "LowerArm", "UpperLeg", "Foot"])
    assert.deepEqual(segment(`left${side}`), humanColliderPlacementMirrored(segment(`right${side}`), `left${side}`));
});

test("places each segment once, in profile order, naming each skeleton bone once", () => {
  const placed: readonly string[] = neutral.segments.map((s: IAutoMovieMotionHumanColliders.ISegment): string => s.bone);
  assert.equal(new Set(placed).size, placed.length);
  const order: readonly string[] = body.profile.segments
    .map(({ bone }): string => bone)
    .filter((bone: string): boolean => placed.includes(bone));
  assert.deepEqual(placed, order);
  assert.equal(new Set(neutral.bones).size, neutral.bones.length);
  for (const bone of neutral.bones) assert.ok(placed.includes(bone));
});

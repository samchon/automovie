import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_TRUNK_POSE_CROUCH_ANKLE } from "../trunk-pose/HUMAN_TRUNK_POSE_CROUCH_ANKLE";
import { deepestDrop } from "./deepestDrop";
import { flexion } from "./flexion";

describe("deepestDrop", () => {
  const body = (shank: number, thigh: number): IAutoMovieMotionHumanBody =>
    ({ measure: { shank, thigh } }) as IAutoMovieMotionHumanBody;
  const versine = (degrees: number): number => 1 - Math.cos((degrees * Math.PI) / 180);

  test("drops a straight leg by each link's versine of its tilt", () => {
    // A thigh alone tilts to the hip's flexion range; a shank alone to the
    // crouching ankle, no farther than the ankle's own range.
    const ankle: number = Math.min(HUMAN_TRUNK_POSE_CROUCH_ANKLE, flexion("leftFoot"));
    assert.ok(nclose(deepestDrop(body(0, 0.45)), 0.45 * versine(flexion("leftUpperLeg")), 1e-12));
    assert.ok(nclose(deepestDrop(body(0.4, 0)), 0.4 * versine(ankle), 1e-12));
  });

  test("scales with the body and adds the links' drops", () => {
    const one: number = deepestDrop(body(0.4, 0.45));
    assert.ok(nclose(deepestDrop(body(0.8, 0.9)), 2 * one, 1e-12));
    assert.ok(nclose(one, deepestDrop(body(0.4, 0)) + deepestDrop(body(0, 0.45)), 1e-12));
    assert.equal(deepestDrop(body(0, 0)), 0);
  });
});

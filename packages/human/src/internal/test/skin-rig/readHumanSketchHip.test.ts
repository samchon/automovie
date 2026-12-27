import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { readHumanFingerGirths } from "../../digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { readHumanSkinJoints } from "../../model/readHumanSkinJoints";
import { partHumanLegs } from "../../profile-loft/limb/partHumanLegs";
import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { sketchHumanSkin } from "../../profile-loft/sketchHumanSkin";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../people/createRegisteredHumanSurvey";
import { perturbHumanSurvey } from "../people/perturbHumanSurvey";
import { readHumanSketchHip } from "./readHumanSketchHip";

type Reading = ReturnType<typeof readHumanSketchHip>;

/**
 * Greatest breadth over both thighs against the hip breadth, which is taken at the seat, as `broadenHumanThigh` states it.
 * DERIVED: 336.4 against 327.5 in 48 women who were measured at both levels (AIST/HQL 2003).
 */
const WIDEST: number = 1.03;

function survey(person: "child" | "averageWoman" | "largeMan") {
  const { params } = HUMAN_TEST_PEOPLE[person];
  const stated = perturbHumanSurvey(params);
  const survey = createRegisteredHumanSurvey({ params: { ...params, body: { ...params.body, anatomy: stated } } });
  const joints = readHumanSkinJoints(survey.bind!, "human.skin");
  assert.ok(joints.success);
  const body = humanBodyAnatomyResolve(survey.parameters);
  const { sketches } = sketchHumanSkin(
    joints.value, body, humanHeadAnatomyResolve(survey.parameters, body),
    readHumanFingerGirths(survey.parameters.extremities), undefined,
    survey.parameters.design?.parts, undefined, survey.construction.accuracy,
  );
  const measurements: readonly Reading[] = [false, true].flatMap((flip) => {
    const read = (trunk: "same" | "opposite" | "paired") =>
      readHumanSketchHip(sketches, joints.value, body, flip, trunk);
    const original = read("same");
    const reflected = read("opposite");
    const paired = read("paired");
    // Reflection exchanges the row diagonals on the trunk. The two thighs
    // already use opposite coordinates and the same ordered vertex indices.
    assert.ok(Math.abs(original.withoutLeft - reflected.withoutRight) <= 1e-8);
    assert.ok(Math.abs(original.withoutRight - reflected.withoutLeft) <= 1e-8);
    assert.ok(Math.abs(paired.withoutLeft - paired.withoutRight) <= 1e-8);
    return [original, paired];
  });
  const { leftUpperLeg, leftLowerLeg, leftFoot, spine } = joints.value;
  const middle = (leftUpperLeg![1] + leftLowerLeg![1]) / 2;
  const [, top] = HUMAN_MEASURE_PLANES.thighCircumference({ joints: joints.value }, stated).point;
  const thigh = Array.from({ length: 49 }, (_, i) => {
    const y = middle + i * (top - middle) / 48;
    return { y, girth: tapeHumanPoints(sliceHumanSkin(y, [sketches.leg!.rows], [])) };
  }).reduce((a, b) => a.girth > b.girth ? a : b);
  /** How much broader both thighs stand at a level than with the legs together. Closing them turns each about its hip until the two meet at the fold. */
  const apart = (y: number): number => 2 * partHumanLegs(stated.thighCircumference, top, leftUpperLeg!, leftFoot!)(top) * Math.max(0, leftUpperLeg![1] - y) / (leftUpperLeg![1] - top);
  return {
    apart,
    girth: stated.hipCircumference, breadth: stated.hipBreadth, depth: stated.buttockDepth,
    thigh: [stated.thighCircumference, thigh.girth, thigh.y, top],
    survey: [stated.glutealFurrowHeight, spine![1]],
    measurements,
  };
}

test.each(["child", "averageWoman", "largeMan"] as const)(
  "both thighs contribute to the hip tape at one level and the hip has its measures on %s",
  (person): void => {
    const { measurements, apart, ...asked } = survey(person);
    const { girth, breadth, depth, thigh } = asked;
    const within = (read: number, wanted: number): boolean => Math.abs(read - wanted) <= Math.max(2, 0.005 * wanted);
    const failures: string[] = [];
    if (!within(thigh[1]!, thigh[0]!)) failures.push(`thigh ${thigh[1]! - thigh[0]!}`);
    for (const { both, station, widest, fold, withoutLeft, withoutRight } of measurements) {
      // At the seat both thighs lie on the halves of the trunk, so either may be missing there. At the fold neither may.
      assert.ok(both.girth >= withoutLeft && both.girth >= withoutRight, JSON.stringify({ both, withoutLeft, withoutRight }));
      assert.ok(fold.both > fold.withoutLeft && fold.both > fold.withoutRight, JSON.stringify(fold));
      // The breadths were measured with the legs together.
      const closed: number = widest.breadth - apart(widest.y);
      if (closed > WIDEST * breadth && !within(closed, WIDEST * breadth))
        failures.push(`widest ${closed - WIDEST * breadth} at ${widest.y}`);
      if (Math.abs(station.girth - girth) >= 0.5) failures.push(`station ${station.girth - girth}`);
      if (!within(both.girth, girth)) failures.push(`girth ${both.girth - girth}`);
      if (!within(both.breadth, breadth)) failures.push(`breadth ${both.breadth - breadth}`);
      if (!within(both.depth, depth)) failures.push(`depth ${both.depth - depth}`);
    }
    assert.deepEqual(failures, [], JSON.stringify({
      failures, ...asked,
      measurements: measurements.map(({ both, station, withoutLeft, withoutRight }) => ({
        station: { y: station.y, girth: station.girth, breadth: station.breadth, trunk: station.trunkGirth },
        seat: { y: both.y, girth: both.girth, breadth: both.breadth, depth: both.depth, back: both.backOwner, side: both.sideOwner, trunk: both.trunkGirth, withoutLeft, withoutRight },
      })),
    }, null, 1));
  },
);

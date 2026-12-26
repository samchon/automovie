import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { readHumanFingerGirths } from "../../digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { readHumanSkinJoints } from "../../model/readHumanSkinJoints";
import { HUMAN_LEG_FORM } from "../../profile-loft/limb/HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "../../profile-loft/limb/HUMAN_TRUNK_FORM";
import { frameHumanLimb } from "../../profile-loft/limb/frameHumanLimb";
import { layHumanTrunkWay } from "../../profile-loft/limb/layHumanTrunkWay";
import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { sketchHumanSkin } from "../../profile-loft/sketchHumanSkin";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../people/createRegisteredHumanSurvey";
import { perturbHumanSurvey } from "../people/perturbHumanSurvey";
import { readHumanSketchHip } from "./readHumanSketchHip";

type Reading = ReturnType<typeof readHumanSketchHip>;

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
      readHumanSketchHip(sketches, joints.value, stated.glutealFurrowHeight, flip, trunk);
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
  const { hips, neck, leftUpperLeg, leftLowerLeg, leftFoot, spine } = joints.value;
  const trunk = frameHumanLimb(layHumanTrunkWay(hips!, neck!), [0, 0, 1]);
  const leg = frameHumanLimb([leftUpperLeg!, leftLowerLeg!, leftFoot!], [0, 0, 1]);
  const seat = HUMAN_TRUNK_FORM.swellings.buttock!.place;
  const from = HUMAN_LEG_FORM.reach.from;
  const middle = (leftUpperLeg![1] + leftLowerLeg![1]) / 2;
  const top = Math.min(stated.glutealFurrowHeight, leftFoot![1] + stated.inseam - 1);
  const thigh = Array.from({ length: 49 }, (_, i) => {
    const y = middle + i * (top - middle) / 48;
    return { y, girth: tapeHumanPoints(sliceHumanSkin(y, [sketches.leg!.rows], [])) };
  }).reduce((a, b) => a.girth > b.girth ? a : b);
  return {
    girth: stated.hipCircumference, breadth: stated.hipBreadth, depth: stated.buttockDepth,
    thigh: [stated.thighCircumference, thigh.girth, thigh.y, top],
    survey: [stated.glutealFurrowHeight, spine![1]],
    trunkCenters: [trunk(seat - 0.2).origin[1], trunk(seat + 0.2).origin[1]],
    thighCenters: [leg(from + 0.3).origin[1], leg(from).origin[1]],
    measurements,
  };
}

test.each(["child", "averageWoman", "largeMan"] as const)(
  "both thighs contribute to the hip tape at one level and the hip has its measures on %s",
  (person): void => {
    const { measurements, ...asked } = survey(person);
    const { girth, breadth, depth, thigh } = asked;
    const within = (read: number, wanted: number): boolean => Math.abs(read - wanted) <= Math.max(2, 0.005 * wanted);
    const failures: string[] = [];
    if (!within(thigh[1]!, thigh[0]!)) failures.push(`thigh ${thigh[1]! - thigh[0]!}`);
    for (const { both, station, widest, withoutLeft, withoutRight } of measurements) {
      assert.ok(both.girth > withoutLeft && both.girth > withoutRight, JSON.stringify({ both, withoutLeft, withoutRight }));
      if (Math.abs(station.girth - girth) >= 0.5) failures.push(`station ${station.girth - girth}`);
      if (!within(both.girth, girth)) failures.push(`girth ${both.girth - girth}`);
      if (!within(widest.breadth, breadth)) failures.push(`breadth ${widest.breadth - breadth}`);
      if (!within(both.depth, depth)) failures.push(`depth ${both.depth - depth}`);
    }
    assert.deepEqual(failures, [], JSON.stringify({
      failures, ...asked,
      measurements: measurements.map(({ both, station, widest, withoutLeft, withoutRight, trunkMaximum }) => ({
        station: { y: station.y, girth: station.girth, breadth: station.breadth, trunk: station.trunkGirth },
        seat: { y: both.y, girth: both.girth, breadth: both.breadth, depth: both.depth, back: both.backOwner, trunk: both.trunkGirth, withoutLeft, withoutRight },
        widest: { y: widest.y, breadth: widest.breadth, side: widest.sideOwner, trunkMaximum },
      })),
    }, null, 1));
  },
);

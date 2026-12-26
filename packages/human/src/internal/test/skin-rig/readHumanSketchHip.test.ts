import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { readHumanFingerGirths } from "../../digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { readHumanSkinJoints } from "../../model/readHumanSkinJoints";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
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

/** Compare an outer thigh adjustment on copies of the rows with the unchanged survey. */
function project(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  { hipCircumference, hipBreadth, glutealFurrowHeight }: ReturnType<typeof perturbHumanSurvey>,
  { widest, both, posterior, station }: Reading,
) {
  const axis = (y: number, side: number): number => {
    const lower: AutoMovieVector3Tuple = joints[side > 0 ? "leftLowerLeg" : "rightLowerLeg"]!;
    const upper: AutoMovieVector3Tuple = joints[side > 0 ? "leftUpperLeg" : "rightUpperLeg"]!;
    return side * (lower[0] + (upper[0] - lower[0]) * (y - lower[1]) / (upper[1] - lower[1]));
  };
  const excess: number = (widest.breadth - hipBreadth) / 2;
  const widthShare: number = widest.sideOwner === "trunk" || excess <= 0
    ? 0 : excess / (widest.breadth / 2 - axis(widest.y, 1));
  const move = (x: number, y: number, side: number, share: number): number =>
    side === 0 ? x : x - side * share * Math.max(0, side * x - axis(y, side));
  // Fit the posterior cut on its own. Recut the projected triangles below
  // to measure the difference between a plane and the vertices around it.
  let probes: number = 0;
  let seatShare: number = 0;
  if (both.girth > hipCircumference && both.y < station.y) {
    let low: number = 0;
    let high: number = 1;
    while ((high - low) * 4 * both.breadth > 0.05) {
      seatShare = (low + high) / 2;
      const tape: number = tapeHumanPoints(posterior.map(([x, z, side]) => [move(x, both.y, side, seatShare), z]));
      ++probes;
      if (Math.abs(tape - hipCircumference) <= 0.05) break;
      if (tape > hipCircumference) low = seatShare;
      else high = seatShare;
    }
  }
  const knots: [number, number][] = [[glutealFurrowHeight, 0], [station.y, 0]];
  if (widthShare > 0 && widest.y < station.y) knots.push([widest.y, widthShare]);
  if (seatShare > 0) knots.push([both.y, seatShare]);
  knots.sort(([a], [b]) => a - b);
  const coefficient = (y: number): number => {
    if (y <= glutealFurrowHeight || y >= station.y) return 0;
    const i: number = knots.findIndex(([height]) => height >= y);
    const [a, from] = knots[i - 1]!;
    const [b, to] = knots[i]!;
    const t: number = (y - a) / (b - a);
    return from + (to - from) * t * t * (3 - 2 * t);
  };
  let visited: number = 0;
  let moved: number = 0;
  const leg = (part: IHumanSkinSketch, sign: number): IHumanSkinSketch => ({
    ...part,
    rows: part.rows.map((row) => row.map(([x, y, z]): AutoMovieVector3Tuple => {
      ++visited;
      const share: number = coefficient(y);
      assert.ok(share >= 0 && share < 1);
      const next: number = sign * move(sign * x, y, sign, share);
      if (x <= axis(y, sign) || y <= glutealFurrowHeight || y >= station.y) assert.equal(next, x);
      if (next !== x) ++moved;
      return [next, y, z];
    })),
  });
  const projected = {
    ...sketches, leg: leg(sketches.leg!, 1),
    ...(sketches["leg.right"] && { "leg.right": leg(sketches["leg.right"], -1) }),
  };
  return { projected, knots, probes, visited, moved };
}

function compare(person: "child" | "averageWoman" | "largeMan") {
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
  const surveyRows = (parts: typeof sketches) => [false, true].flatMap((flip) => {
    const read = (trunk: "same" | "opposite" | "paired") =>
      readHumanSketchHip(parts, joints.value, stated.glutealFurrowHeight, flip, trunk);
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
  const measurements = surveyRows(sketches);
  const { projected, ...cost } = project(sketches, joints.value, stated, measurements[0]!);
  const trial = surveyRows(projected);
  const innerChange: number = Math.max(...trial.flatMap(({ gaps }, j) => gaps.flatMap((pair, i) =>
    pair.map((x, k) => {
      const before: number = measurements[j]!.gaps[i]![k]!;
      return before === x ? 0 : Math.abs(before - x);
    }))));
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
    person, girth: stated.hipCircumference, breadth: stated.hipBreadth, depth: stated.buttockDepth,
    thigh: [stated.thighCircumference, thigh.girth, thigh.y, top],
    survey: [stated.glutealFurrowHeight, spine![1]],
    trunkCenters: [trunk(seat - 0.2).origin[1], trunk(seat + 0.2).origin[1]],
    thighCenters: [leg(from + 0.3).origin[1], leg(from).origin[1]],
    measurements, trial, cost, innerChange,
  };
}

test("both thighs contribute to the large man's hip tape at the same level in the three surveys", (): void => {
  const people = [compare("child"), compare("averageWoman"), compare("largeMan")];
  const within = (read: number, asked: number): boolean => Math.abs(read - asked) <= Math.max(2, 0.005 * asked);
  const failures: string[] = [];
  for (const { person, girth, breadth, depth, thigh, measurements, trial, innerChange } of people) {
    if (!within(thigh[1]!, thigh[0]!)) failures.push(`${person} thigh ${thigh[1]! - thigh[0]!}`);
    if (innerChange > 1e-8) failures.push(`${person} medial ${innerChange}`);
    for (const { both, station, widest, withoutLeft, withoutRight } of [...measurements, ...trial]) {
      assert.ok(both.girth > withoutLeft && both.girth > withoutRight, JSON.stringify({ person, both, withoutLeft, withoutRight }));
      if (Math.abs(station.girth - girth) >= 0.5) failures.push(`${person} station ${station.girth - girth}`);
      if (!within(both.girth, girth)) failures.push(`${person} girth ${both.girth - girth}`);
      if (!within(widest.breadth, breadth)) failures.push(`${person} breadth ${widest.breadth - breadth}`);
      if (!within(both.depth, depth)) failures.push(`${person} depth ${both.depth - depth}`);
    }
  }
  const summarize = ({ both, station, widest, withoutLeft, withoutRight, trunkMaximum }: Reading) =>
    [station.girth, both.girth, both.depth, widest.breadth, widest.y, withoutLeft, withoutRight,
      station.y, both.y, both.breadth, trunkMaximum, both.trunkGirth, both.backOwner, widest.sideOwner];
  const readings = people.map(({ measurements, trial, ...rest }) => ({
    ...rest, measurements: measurements.map(summarize), trial: trial.map(summarize),
  }));
  assert.deepEqual(failures, [], JSON.stringify(readings));
});

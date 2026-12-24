import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { humanMalleolarLine } from "./humanMalleolarLine";
import { registerHumanSkinFrames } from "./registerHumanSkinFrames";

test("the shin follows the malleoli and the knee keeps the foot's heading on both sides", (): void => {
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const line: [number, number] = [-1, 4];
  const { frames, leftFrames } = registerHumanSkinFrames(survey.bind!, { left: line, right: line });
  for (const [side, limb] of [[1, frames], [-1, leftFrames]] as const) {
    const [tibia, knee, foot]: IAutoMovieHumanSegmentFrame[] =
      ["tibia", "knee", "foot"].map((name) => limb.get(name)!);
    assert.deepEqual(tibia!.origin, knee!.origin);
    assert.deepEqual(tibia!.axes[1], knee!.axes[1]);
    // Seen along the shin, the lateral malleolus lies toward the outer side and the heel.
    const outward: AutoMovieVector3Tuple = V.scale(tibia!.axes[2], side);
    const plane = (axis: AutoMovieVector3Tuple): number => V.dot(outward, axis);
    assert.ok(plane(V.scale(knee!.axes[2], side)) > 0);
    assert.ok(plane(knee!.axes[0]) < 0);
    // The malleoli, the shin and the third axis lie in one plane.
    const malleoli: AutoMovieVector3Tuple = V.combine([[line[0], foot!.axes[0]], [side * line[1], foot!.axes[2]]]);
    assert.ok(Math.abs(V.dot(V.cross(malleoli, tibia!.axes[1]), tibia!.axes[2])) < 1e-12);
    assert.ok(Math.abs(V.dot(V.cross(foot!.axes[2], knee!.axes[1]), knee!.axes[2])) < 1e-12);
  }
});

test("only the proportion of a foot turns its malleolar line", (): void => {
  const slope = (length: number, breadth: number): number => {
    const [ahead, outward]: [number, number] = humanMalleolarLine({ footLength: length, footBreadth: breadth }, "female");
    assert.ok(outward > 0);
    return ahead / outward;
  };
  assert.ok(Math.abs(slope(240, 96) - slope(120, 48)) < 1e-12);
  // The line holds its place on the plan, so a slim foot turns it further back.
  assert.ok(slope(240, 80) < slope(240, 96));
  assert.notDeepEqual(humanMalleolarLine(undefined, "female"), humanMalleolarLine(undefined, "male"));
});

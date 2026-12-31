import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { humanMalleolarLine } from "./humanMalleolarLine";
import { registerHumanSkinFrames } from "./registerHumanSkinFrames";

test("the shin follows the malleoli on both sides", (): void => {
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const line: [number, number] = [-1, 4];
  const { frames, leftFrames } = registerHumanSkinFrames(survey.bind!, { left: line, right: line });
  for (const [side, limb] of [[1, frames], [-1, leftFrames]] as const) {
    const [tibia, foot]: IAutoMovieHumanSegmentFrame[] = ["tibia", "foot"].map((name) => limb.get(name)!);
    // Seen along the shin, the lateral malleolus lies toward the outer side and the heel.
    const outward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(tibia!.axes[2], side);
    const plane = (axis: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.dot(outward, axis);
    assert.ok(plane(AutoMovieGeometrySolidVector.scale(foot!.axes[2], side)) > 0);
    assert.ok(plane(foot!.axes[0]) < 0);
    // The malleoli, the shin and the third axis lie in one plane.
    const malleoli: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([[line[0], foot!.axes[0]], [side * line[1], foot!.axes[2]]]);
    assert.ok(Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(malleoli, tibia!.axes[1]), tibia!.axes[2])) < 1e-12);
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

for (const count of [16, 32])
  test(`Reject degenerate segment frames after floating point cancellation in ${count} binds`, (): void => {
    const survey = createRegisteredHumanSurvey();
    const line: [number, number] = [-1, 4];
    const original = (): ReturnType<typeof registerHumanSkinFrames> =>
      registerHumanSkinFrames(survey.bind!, { left: line, right: line });
    const clean = original();
    let rejected: number = 0;
    for (let i: number = 0; i < count; ++i) {
      // Native [x,y,z] becomes [-z,y,x] in the source bind, in metres.
      const length: number = (i + 1) / 1000;
      function forearm(side: number) {
        const bind = survey.bind!.map((branch) => ({
          ...branch,
          stations: branch.stations.map((station) => {
            const { joints } = station;
            if (joints.includes("rightLowerArm"))
              return { ...station, position: { x: 0, y: length, z: length } };
            if (joints.includes("rightHand"))
              return { ...station, position: { x: 0, y: 0, z: 0 } };
            if (joints.includes("rightLittleProximal"))
              return { ...station, position: { x: 0.03, y: 0, z: 0 } };
            if (joints.includes("rightIndexProximal"))
              return { ...station, position: { x: 0.03 - side, y: length, z: length } };
            return station;
          }),
        }));
        return registerHumanSkinFrames(bind, { left: line, right: line }).frames.get("forearm")!;
      }
      try {
        forearm(0);
      } catch (error) {
        assert.match(String(error), /no direction/u);
        ++rejected;
      }
      for (const side of [length, length * 1e-8]) {
        const [x, y, z] = forearm(side).axes;
        assert.ok(Math.abs(AutoMovieGeometrySolidVector.dot(y, z)) < 1e-12);
        assert.ok(Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(x, y), z) - 1) < 1e-12);
      }
    }
    assert.equal(rejected, count);
    assert.deepEqual(original(), clean);
  });

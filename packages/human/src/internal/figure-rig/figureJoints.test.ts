import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanJointRange,
  IAutoMovieRig,
  IAutoMovieRigPose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { stateHumanSkinRig } from "../skin-rig/stateHumanSkinRig";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { deriveHumanTubeRig } from "../test/skin-rig/deriveHumanTubeRig";
import { readSwingRows } from "./readSwingRows";

const compiler: AutoMovieCompiler = new AutoMovieCompiler();

/** The rig of the figure of a person with some joints of their own. */
function figureOf(jointRanges: readonly IAutoMovieHumanJointRange[]): IAutoMovieRig {
  const { params, mass } = HUMAN_TEST_PEOPLE.averageMan;
  const result = compiler.model.product({
    type: "human", id: "person",
    parameters: { ...params, body: { ...params.body, jointRanges } }, massKg: mass,
  }, { type: "rig" });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return { ...result.value };
}

/** The rig of a drawn skin of a person with some joints of their own. */
function skinOf(jointRanges: readonly IAutoMovieHumanJointRange[]): IAutoMovieRig {
  const body = createHumanTubeConstruction();
  const derived = deriveHumanTubeRig({ ...body, options: { ...body.options, jointRanges } });
  const { rig } = stateHumanSkinRig({
    ...derived, skeleton: { ...derived.skeleton, helpers: [], floors: [] }, expressionJoints: [],
  });
  return { ...rig };
}

const poserOf = (rig: IAutoMovieRig) =>
  AutoMovieGeometryRigPoseOperations.prepareRigPoser({ rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });

const ask = (of: string, axis: string, value: number): IAutoMovieRigPose =>
  ({ root: null, values: [{ coordinate: { of, axis }, value }] });

describe("the joints of a person who moves otherwise than most", (): void => {
  afterAll(() => compiler.close());

  test("a knee that bends to 90 degrees is told of a full squat alike by the figure and by the skin", (): void => {
    const own: readonly IAutoMovieHumanJointRange[] = [{ joint: "leftLowerLeg", flexion: { min: 0, max: 90 } }];
    const [figure, skin] = [figureOf(own), skinOf(own)].map((rig) =>
      AutoMovieGeometryRigPoseOperations.checkRigPose(poserOf(rig).rig, ask("leftLowerLeg", "flexion", 140)));
    assert.equal(figure!.length, 1);
    const [fault] = figure!;
    assert.ok(fault?.reason === "range");
    assert.deepEqual([fault.value, fault.taken, fault.most, fault.unit], [140, 90, 90, "deg"]);
    assert.deepEqual(skin!.map((one) => one.reason === "range" && [one.coordinate, one.value, one.most, one.unit]),
      [[fault.coordinate, 140, 90, "deg"]]);
    // The other knee keeps the usual range.
    for (const rig of [figureOf(own), skinOf(own)])
      assert.deepEqual(AutoMovieGeometryRigPoseOperations.checkRigPose(poserOf(rig).rig, ask("rightLowerLeg", "flexion", 120)), []);
  });

  test("the stated age of a person counts in the strength of the joints, after that of a prior", (): void => {
    const { params, mass } = HUMAN_TEST_PEOPLE.averageMan;
    const strengthsAt = (ageYears?: number, prior?: number): string => {
      const result = compiler.model.product({
        type: "human", id: "person", massKg: mass,
        parameters: { ...params, body: { ...params.body, ...(ageYears === undefined ? {} : { ageYears }) } },
        ...(prior === undefined ? {} : { prior: { type: "mass", massKg: mass, ageYears: prior } }),
      }, { type: "rig" });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      return JSON.stringify(result.value.joints!.map(({ motion }) =>
        (motion.type === "axes" ? motion.axes : [motion.x, motion.y, motion.twist]).map(({ strength }) => strength)));
    };
    assert.notEqual(strengthsAt(20), strengthsAt(70));
    assert.equal(strengthsAt(20, 70), strengthsAt(undefined, 70));
  });

  test("a collarbone that cannot rise lets the arm rise without it", (): void => {
    const still: readonly IAutoMovieHumanJointRange[] = [{ joint: "leftShoulder", abduction: { min: 0, max: 0 } }];
    const riseOf = (rig: IAutoMovieRig): number => {
      const poser = poserOf(rig);
      return poser.valueOf({ of: "leftShoulder", axis: "abductionFollows" })!(poser.pose(ask("leftUpperArm", "y", -130)));
    };
    assert.ok(riseOf(figureOf([])) > 5);
    assert.ok(nclose(riseOf(figureOf(still)), 0, 1e-12));
  });

  test("a stated raise of the arm counts against the trunk, so the collarbone gives its part of it", (): void => {
    const { joints, couplings } = figureOf([{ joint: "rightUpperArm", abduction: { min: -10, max: 100 } }]);
    const motion = joints!.find(({ id }) => id === "rightUpperArm")!.motion;
    const coupling = couplings!.find((one) => one.type === "swing" && one.ball === "rightUpperArm");
    assert.ok(motion.type === "ball" && coupling?.type === "swing");
    const { least, most } = motion.y.range!;
    assert.equal(least, -10);
    assert.ok(most < 100);
    assert.ok(nclose(most + readSwingRows(coupling.rows, most), 100, 1e-9));
    // Before the collarbone goes along, the whole raise is that of the ball.
    const low = figureOf([{ joint: "rightUpperArm", abduction: { min: 0, max: 5 } }]);
    const lowMotion = low.joints!.find(({ id }) => id === "rightUpperArm")!.motion;
    assert.ok(lowMotion.type === "ball" && nclose(lowMotion.y.range!.most, 5, 1e-9));
  });
});

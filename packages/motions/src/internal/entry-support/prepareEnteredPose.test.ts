import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareEnteredPose } from "./prepareEnteredPose";

describe("prepareEnteredPose", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const placed: IAutoMovieRigidTransform = {
    position: { x: 0.4, y: 0.9, z: -1.2 },
    rotation: { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) },
  };
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: { translation: placed.position, rotation: placed.rotation, scale: { x: 1, y: 1, z: 1 } },
    joints: [
      { bone: "leftLowerLeg", flexion: 40, abduction: 0, twist: 0 },
      { bone: "rightUpperArm", flexion: 0, abduction: 15, twist: -10 },
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { pose });
  const root = (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedRoot =>
    part.tracks[0] as IAutoMovieMotionHumanPreparedRoot;

  test("holds the displayed root and every joint from zero to the end", () => {
    const part: IAutoMovieMotionHumanPreparedPart = prepareEnteredPose(context, 2.5);
    assert.equal(part.tracks.length, 1 + pose.joints.length);
    assert.equal(root(part).type, "root");
    assert.equal(root(part).start, 0);
    assert.equal(root(part).end, 2.5);
    assert.deepEqual(root(part).position.coefficients, [0.4, 0.9, -1.2]);
    assert.equal(root(part).position.degree, 0);
    const joints = part.tracks.slice(1) as IAutoMovieMotionHumanPreparedJoint[];
    assert.deepEqual(joints.map(({ bone }) => bone), ["leftLowerLeg", "rightUpperArm"]);
    assert.deepEqual(joints[0]!.angles.coefficients, [40, 0, 0]);
    assert.deepEqual(joints[1]!.angles.coefficients, [0, 15, -10]);
    for (const joint of joints) {
      assert.equal(joint.entered, true);
      assert.equal(joint.blend, "replace");
      assert.equal(joint.end, 2.5);
    }
  });

  test("a held pose reads each live degree once and owns its exact samples across attempts", (): void => {
    const reads: string[] = [];
    let angle: number = -0;
    const live: IAutoMovieMotionHumanActionContext = {
      ...context,
      entry: {
        ...context.entry,
        pose: {
          ...pose,
          joints: [{
            bone: "leftLowerLeg",
            get flexion(): number { reads.push("flexion"); return angle; },
            get abduction(): null { reads.push("abduction"); return null; },
            get twist(): number { reads.push("twist"); return Number.MIN_VALUE; },
          }],
        },
      },
    };
    function hold(end: number): IAutoMovieMotionHumanPreparedJoint {
      const joint: IAutoMovieMotionHumanPreparedTrack | undefined = prepareEnteredPose(live, end).tracks[1];
      assert.ok(joint?.type === "joint");
      return joint;
    }
    const initial: IAutoMovieMotionHumanPreparedJoint = hold(1);
    angle = 12;
    const changed: IAutoMovieMotionHumanPreparedJoint = hold(2);
    assert.deepEqual(reads, ["flexion", "abduction", "twist", "flexion", "abduction", "twist"]);
    // Single keys are copied bit-for-bit. No interpolation or rounding occurs.
    assert.deepEqual(initial.angles, { times: [0], width: 3, degree: 0, coefficients: [-0, 0, Number.MIN_VALUE] });
    assert.deepEqual(changed.angles.coefficients, [12, 0, Number.MIN_VALUE]);
    assert.deepEqual([initial.end, changed.end], [1, 2]);
    assert.notEqual(initial.angles.times, changed.angles.times);
    Reflect.set(changed.angles.coefficients, 0, -15);
    assert.ok(Object.is(initial.angles.coefficients[0], -0));
    assert.equal(hold(3).angles.coefficients[0], 12);
    for (angle of [NaN, Infinity, -Infinity]) {
      reads.length = 0;
      assert.throws((): IAutoMovieMotionHumanPreparedJoint => hold(1), /Invalid generated vector curve/);
      assert.deepEqual(reads, ["flexion", "abduction", "twist"]);
    }
  });

  test("keeps each entry support as a contact over the whole action", () => {
    const part: IAutoMovieMotionHumanPreparedPart = prepareEnteredPose(context, 1);
    assert.deepEqual(
      part.contacts,
      context.entry.supports.map((support) => ({ ...support, start: 0, end: 1 })),
    );
    assert.deepEqual(part.inputs, []);
  });

  test("places a pose without a root at the entry posture's root and heading", () => {
    const rootless: IAutoMovieMotionHumanActionContext = {
      ...context,
      entry: { ...context.entry, pose: { ...pose, root: null } },
    };
    const part: IAutoMovieMotionHumanPreparedPart = prepareEnteredPose(rootless, 1);
    const { x, y, z } = context.entry.posture.root;
    assert.deepEqual(root(part).position.coefficients, [x, y, z]);
    const heading = humanPostureHeading(context.entry.posture);
    const expected: IAutoMovieMotionHumanPreparedPart = prepareEnteredPose(
      { ...context, entry: { ...context.entry, pose: { ...pose, root: { translation: { x, y, z }, rotation: heading, scale: { x: 1, y: 1, z: 1 } } } } },
      1,
    );
    assert.deepEqual(root(part).rotation, root(expected).rotation);
  });

  test("reads a carried entry in its opening frame through the carrier's input", () => {
    const opening: IAutoMovieRigidTransform = {
      position: { x: 1, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const input = { name: "saddle", target: { type: "world" as const, transform: opening } };
    const contacts = [{ ...context.entry.supports[0]!, start: 0, end: 1 }];
    const part: IAutoMovieMotionHumanPreparedPart = prepareEnteredPose(context, 1, { opening, input, contacts });
    const relative: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative(opening)(placed);
    const { x, y, z } = relative.position;
    assert.deepEqual(root(part).position.coefficients, [x, y, z]);
    assert.equal(root(part).input, "saddle");
    assert.deepEqual(part.inputs, [input]);
    assert.deepEqual(part.contacts, contacts);
  });
});

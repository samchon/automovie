import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionTrajectoryPlanner,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieJointSpherical,
  IAutoMovieMotionLegged,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import type { ILeggedPoseProps } from "./ILeggedPoseProps";
import { planLeggedPose } from "./planLeggedPose";

type Link = "body" | "mount" | "hip" | "knee" | "hoof";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const BALL: IAutoMovieJointSpherical = {
  type: "spherical",
  axes: {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 0, z: 1 },
    twist: { x: 0, y: 1, z: 0 },
  },
  limit: { type: "free" },
};
const ENTITY: IAutoMovieEntity<Link> = {
  id: "support",
  profile: null,
  rig: {
    id: "support",
    bones: [
      { bone: "body", parent: null, rest: at(0, 0), joint: { type: "fixed" } },
      {
        bone: "mount",
        parent: "body",
        rest: at(0.5, 0),
        joint: { type: "fixed" },
      },
      { bone: "hip", parent: "mount", rest: at(1.5, 0), joint: BALL },
      { bone: "knee", parent: "hip", rest: at(-1, 0.125), joint: BALL },
      { bone: "hoof", parent: "knee", rest: at(-1, -0.125), joint: BALL },
    ],
  },
  bodies: [],
  sites: [],
  slots: [],
  effectors: [
    {
      id: "foot",
      kind: "foot",
      side: "left",
      link: "hoof",
      chain: ["hip", "knee", "hoof"],
      contact: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    },
  ],
};

void test("lowers the body and its limb mount while retaining the planted sole", () => {
  const plan = planLeggedPose(fixture());
  assert(!("success" in plan), "the support fixture must be admitted");
  assert.deepEqual([plan.start, plan.end], [0, 2]);
  const reader = AutoMovieEngineEntity.prepare(ENTITY);
  // The leg's two links each span sqrt(65)/8 m, of which the cap admits 97%.
  // The hip starts 2 m above ground and the sole plants halfway along the path.
  const softReach = 0.97 * Math.sqrt(65) / 4;
  const offGrid = 1.9375;
  const offGridPose: IAutoMovieMotionPose<Link> = plan.pose(offGrid);
  for (const [time, height] of [
    [offGrid, Math.sqrt(softReach ** 2 - (0.25 * (offGrid - 1)) ** 2) - 2],
    [0, Math.sqrt(softReach ** 2 - 0.25 ** 2) - 2],
    [1, -0.125],
    [2, Math.sqrt(softReach ** 2 - 0.25 ** 2) - 2],
  ] as const) {
    const pose: IAutoMovieMotionPose<Link> = plan.pose(time);
    assert(Math.abs(pose.root.position.y - height) <= 1e-9, `root at ${time} s`);
    const sole = reader.pose(pose).effectors.foot!;
    assert(
      Math.hypot(sole.position.x, sole.position.y, sole.position.z - 0.25) <= 1e-9,
      `position of the planted sole at ${time} s`,
    );
    const { x, y, z, w } = sole.rotation;
    assert(
      2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) <= 1e-9,
      `attitude of the planted sole at ${time} s`,
    );
  }
  assert.deepEqual(plan.pose(offGrid), offGridPose);
  assert.deepEqual(plan.pose(-0.25), plan.pose(0));
  assert.deepEqual(plan.pose(2.25), plan.pose(2));
});

void test("refuses an effector without a prepared stance", () => {
  const props = fixture();
  const result = planLeggedPose({
    ...props,
    footfalls: { ...props.footfalls, stances: [] },
  });
  assert("success" in result && result.success === false);
  assert.deepEqual([result.axis, result.value], ["trajectory", "foot"]);
});

function fixture(): ILeggedPoseProps<"walk", "foot", Link> {
  const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 0.5 }],
    cruise: 0.25,
    startSpeed: 0.25,
    endSpeed: 0.25,
  });
  assert(trajectory.success);
  const footfalls: IAutoMovieMotionLegged.IPlan<"walk", "foot"> = {
    cycle: AutoMovieEngineMotionCycle.prepareFromTime({
      name: "stride",
      start: 0,
      frequency: 0.25,
    }),
    strides: [
      {
        index: 0,
        start: 0,
        end: 4,
        gait: "walk",
        lead: "left",
        footfalls: [{ effector: "foot", touchdown: 0, duty: 0.5 }],
        settled: 1,
        pairs: [],
      },
    ],
    stances: [{ effector: "foot", count: 1, stride: 0, start: 0, end: 2 }],
    instants: [],
  };
  return {
    reading: {
      table: {
        limbs: [{ effector: "foot", pair: "support", side: "left" }],
        order: ["walk"],
        gaits: {
          walk: {
            rows: [{ speed: 0.25, stride: 4, deviation: 0, stance: 2 }],
            phases: { foot: 0 },
            bob: 0.125,
            nod: { range: 0, timing: "bob" },
            fold: { support: 0 },
            lift: { support: 0 },
          },
        },
        reference: 1,
        hysteresis: 0,
        follow: { support: 0 },
      },
      pairs: ["support"],
      quadruped: false,
      scale: 1,
      tempo: 0,
      hip: 2,
      mass: undefined,
    },
    footfalls,
    trajectory: trajectory.plan,
    entity: ENTITY,
    neck: undefined,
    ground: undefined,
    withers: 1,
    lean: false,
    tail: undefined,
  };
}

function at(y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y, z },
    rotation: IDENTITY,
    scale: { x: 1, y: 1, z: 1 },
  };
}

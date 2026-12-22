import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanCollaboration as Collaboration } from "../../../templates/interaction/social/AutoMovieMotionHumanCollaboration";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { FACING, BESIDE, prop } = socialActCase;

const ROUTE = {
  target: { type: "world", transform: {
    position: { x: 0, y: 0, z: 1.8 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  } },
} as const;
const TIMING = { approach: 0.7, hold: 2.5, withdraw: 0.6 } as const;

/** Work and protection done together: each performer plays a stated part. */
export function collaborationFeatures(): readonly IMotionFeatureCase[] {
  return [
    socialActCase({
      name: "collaboration-escort", performers: BESIDE, order: ["walk", "release"],
      tracks: [
        ["a", "act", () => escort()[0]],
        ["b", "act", () => escort()[1]],
      ],
    }),
    socialActCase({
      name: "collaboration-pull-rescue", performers: ROPE_ENDS,
      order: ["taken", "pull1", "step1", "pull2", "step2", "won"],
      props: [prop("rope", { x: 0, y: 1.05, z: 0.8 }, {
        nearLeft: { x: 0, y: 0, z: -0.35 }, nearRight: { x: 0, y: 0, z: -0.45 },
        farLeft: { x: 0, y: 0, z: 0.35 }, farRight: { x: 0, y: 0, z: 0.45 },
      })],
      tracks: [
        ["a", "act", () => tugOfWar()[0]!],
        ["b", "act", () => tugOfWar()[1]!],
      ],
    }),
    socialActCase({
      name: "collaboration-shield", performers: FACING, order: ["ready", "relax"],
      tracks: [
        ["a", "act", () => shield()[0]],
        ["b", "act", () => shield()[1]],
      ],
    }),
    socialActCase({
      name: "collaboration-bucket-brigade", performers: LINE, order: ["clasp", "release"],
      props: [prop("bucket", { x: 0, y: 1.05, z: 0.3 }, {
        near: { x: 0.05, y: 0.15, z: 0 }, far: { x: -0.05, y: 0.15, z: 0 },
      })],
      tracks: [
        ["a", "give-bucket-1", () => relay("give-bucket-1"), relay("lift-bucket")],
        ["b", "take-bucket-1", () => relay("take-bucket-1")],
      ],
    }),
  ];
}

const LINE = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: -0.7, y: 0, z: 0 } },
  { subject: "c", body: "m-average", at: { x: -1.4, y: 0, z: 0 } },
];

/** Two people who face one another along a rope. */
const ROPE_ENDS = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 1.6 }, yaw: 180 },
];

function relay(action: string): IAutoMovieMotionHumanPlay {
  return Collaboration.bucketBrigadePass({
    ...Collaboration.BUCKET_LINE,
    line: [
      { performer: "a", hand: "right", downstream: "right" },
      { performer: "b", hand: "left", downstream: "right" },
      { performer: "c", hand: "left", downstream: "right" },
    ],
    items: [{
      prop: "bucket", handles: ["near", "far"], target: { to: { x: -1.4, y: 0.75, z: 0.4 }, yaw: 0 },
    }],
  }).find((row) => row.action === action)!.play;
}

/** The first puller wins: the rope and the second puller come 0.15 m a heave. */
function tugOfWar(): readonly IAutoMovieMotionHumanPlay[] {
  const rope = (z: number) => ({
    position: { x: 0, y: 1.05, z }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const near = (z: number) => ({ left: sole(0.1, z, 0), right: sole(-0.1, z, 0) });
  const far = (z: number) => ({ left: sole(-0.1, z, 180), right: sole(0.1, z, 180) });
  return Collaboration.tugOfWarAndPullRescue({
    mode: "tugOfWar", rope: "rope", stance: Collaboration.PULLING_STANCES.tugOfWar,
    seconds: { approach: 0.7, taut: 0.6, relax: 0.6 },
    frame: { type: "world", transform: {
      position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } },
    rest: rope(0.8),
    heaves: [
      { pullSeconds: 0.7, stepSeconds: 0.6, pose: rope(0.65) },
      { pullSeconds: 0.7, stepSeconds: 0.6, pose: rope(0.5) },
    ],
    pullers: [
      {
        performer: "a", action: "act", lead: "right", steps: [near(-0.15), near(-0.3)],
        grips: { left: { site: "nearLeft" }, right: { site: "nearRight" } },
      },
      {
        performer: "b", action: "act", lead: "right", steps: [far(1.45), far(1.3)],
        grips: { left: { site: "farLeft" }, right: { site: "farRight" } },
      },
    ],
  });
}

/** A place for one sole on the floor, facing ahead or turned round. */
function sole(x: number, z: number, yaw: 0 | 180): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: {
    position: { x, y: 0, z },
    rotation: yaw === 0 ? { x: 0, y: 0, z: 0, w: 1 } : { x: 0, y: 1, z: 0, w: 0 },
  } };
}

function escort() {
  return Collaboration.escortByElbowAndGuide({
    ...TIMING, guide: { performer: "b", action: "act" },
    guest: { performer: "a", action: "act" }, route: ROUTE,
    back: "upperBack", side: "right",
  });
}

function shield() {
  return Collaboration.blockAndShieldPartner({
    protector: { performer: "a", action: "act" },
    protected: { performer: "b", action: "act" },
    ...Collaboration.BLOCK_INTENSITIES.urgent, holdSeconds: 2, withdrawSeconds: 0.6,
    route: { target: { type: "world", transform: {
      position: { x: 0, y: 0, z: 0.1 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } } },
    threat: { type: "world", transform: {
      position: { x: 0, y: 1.4, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } },
    arms: [{ side: "left", on: "hipLeft" }, { side: "right", on: "hipRight" }],
    retreat: { target: { type: "world", transform: {
      position: { x: 0, y: 0, z: 0.7 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
    } } },
    clutch: { side: "right", on: "shoulderRight" },
  });
}

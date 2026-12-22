import {
  AutoMovieArchetypeCookingPot,
  AutoMovieArchetypeCord,
  AutoMovieArchetypePlyoBox,
  AutoMovieArchetypeWall,
} from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanCollaboration as Collaboration } from "../../../templates/interaction/social/AutoMovieMotionHumanCollaboration";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { FACING, BESIDE, at, fixture, loose, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/collaborationFeatures.ts",
  line: 1,
  column: 1,
};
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
      props: [parapet(), rope()],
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
    bucketBrigade(),
  ];
}

/** A line of three, each to the right of the one before. */
const LINE: readonly IMotionFeatureCase.IPerformer[] = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: -0.7, y: 0, z: 0 } },
  { subject: "c", body: "m-average", at: { x: -1.4, y: 0, z: 0 } },
];

/** Metres of either pile's top above the floor. */
const PILE: number = 0.75;

/** Each person takes the pail from one neighbour and gives it to the other. */
function bucketBrigade(): IMotionFeatureCase {
  return {
    name: "collaboration-bucket-brigade",
    location: LOCATION,
    performers: LINE,
    props: [
      pile("source", 0),
      pile("stack", -1.4),
      loose("bucket", AutoMovieArchetypeCookingPot.create({
        location: LOCATION, kind: "stockpot", mass: 2.4,
      }, 1), at(-0.2, PILE, 0.4)),
    ],
    get composition() {
      const acts = Collaboration.bucketBrigadePass({
        ...Collaboration.BUCKET_LINE,
        line: [
          { performer: "a", hand: "right", downstream: "right" },
          { performer: "b", hand: "left", downstream: "right" },
          { performer: "c", hand: "left", downstream: "right" },
        ],
        items: [{
          prop: "bucket", handles: ["leftHandle", "rightHandle"],
          target: { to: { x: -1.25, y: PILE, z: 0.4 }, yaw: 0 },
        }],
      }).map(({ action, play }) => ({ id: action, ...play }));
      const [lift, give1, take1, give2, take2, stack] = acts;
      const [a, b1] = AutoMovieMotionHumanChain.together([
        { chain: standing("a").play(lift!), playing: give1! },
        { chain: standing("b"), playing: take1! },
      ]);
      const [b, c] = AutoMovieMotionHumanChain.together([
        { chain: b1!, playing: give2! },
        { chain: standing("c"), playing: take2! },
      ]);
      return [a!, b!, c!.play(stack!)];
    },
    promises: [{
      type: "order",
      instants: ["offered", "offerEnd"].map((event) => ({
        type: "event" as const, subject: "a", action: "give-bucket-1", event,
      })),
    }],
  };
}

function standing(who: string): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(who, LOCATION)
    .play({ id: "stand", ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) });
}

function pile(id: string, x: number): IAutoMovieMotionPerformance.IProp {
  return fixture(id, AutoMovieArchetypePlyoBox.create({
    location: LOCATION, kind: "wood", height: PILE, width: 0.6, depth: 0.5, mass: 25,
  }), at(x, 0, 0.5));
}

/**
 * A rope lies along X on a parapet, its ends hanging over, and a puller stands
 * beyond each end, the rope to the left of both.
 */
const ROPE = { length: 3, rows: 31, height: 1.067, parapet: 2.42, thickness: 0.3 } as const;
const MARK = { x: 1.6, z: 0.06 } as const;
const ROPE_ENDS: readonly IMotionFeatureCase.IPerformer[] = [
  { subject: "a", body: "m-average", at: { x: -MARK.x, y: 0, z: MARK.z }, yaw: 90 },
  { subject: "b", body: "m-average", at: { x: MARK.x, y: 0, z: -MARK.z }, yaw: -90 },
];

function parapet(): IAutoMovieMotionPerformance.IProp {
  return fixture("parapet", AutoMovieArchetypeWall.create({
    location: LOCATION, kind: "low", height: ROPE.height, length: ROPE.parapet,
    thickness: ROPE.thickness, mass: 900,
  }), at(0, 0, 0));
}

function rope(): IAutoMovieMotionPerformance.IProp {
  const { height, length, parapet: span, rows, thickness } = ROPE;
  return AutoMovieMotionHumanObject.textile({
    id: "rope", location: LOCATION, frame: at(0, height, 0),
    subject: AutoMovieArchetypeCord.create({
      location: LOCATION, id: "rope", model: "rope", length, diameter: 0.02, linearMass: 0.25,
    }),
  }, {
    columns: 1, rows, friction: 0.42,
    solver: {
      ...SOFT_SOLVER, fixedStepDuration: 1 / 180, referenceSpeed: 0.75, maxSteps: 1800, drag: 0.7,
      iterations: 8,
      stiffness: { structural: 1, shear: 0, bend: 0.2 },
      compliance: { structural: 0.0000003, shear: 0, bend: 0.0004 },
    },
    colliders: [
      { kind: "box", id: "parapet",
        min: { x: -span / 2, y: 0, z: -thickness / 2 },
        max: { x: span / 2, y: height, z: thickness / 2 } },
      { kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 },
    ],
  });
}

/** The first puller wins: the rope and the second puller come 0.1 m a heave. */
function tugOfWar(): readonly IAutoMovieMotionHumanPlay[] {
  const HEAVE: number = -0.1;
  const { height, length, rows } = ROPE;
  /** One puller's hands on two particles, right one ahead, and the soles beside the mark. */
  function puller(performer: string, side: 1 | -1, left: number, right: number) {
    const hand = (particle: number, drawn: number, lift: number): IAutoMovieMotionFrameTargetWorld =>
      world(length * (0.5 - particle / (rows - 1)) + drawn, height + lift, 0);
    const hands = (drawn: number, lift: number) =>
      ({ left: hand(left, drawn, lift), right: hand(right, drawn, lift) });
    // The left of someone who faces +X is -Z.
    const sole = (drawn: number, z: number): IAutoMovieMotionFrameTargetWorld =>
      world(side * MARK.x + drawn, 0, z, -side * 90);
    return {
      performer, action: "act", lead: "right" as const,
      grasp: {
        left: { particle: left, at: hand(left, 0, 0) },
        right: { particle: right, at: hand(right, 0, 0) },
      },
      taut: hands(0, 0.08),
      heaves: [1, 2].map((n) => ({
        hands: hands(n * HEAVE, 0.08),
        soles: {
          left: sole(n * HEAVE, side * (0.1 - MARK.z)),
          right: sole(n * HEAVE, side * (-0.1 - MARK.z)),
        },
      })),
    };
  }
  return Collaboration.tugOfWarAndPullRescue({
    mode: "tugOfWar", rope: "rope", stance: Collaboration.PULLING_STANCES.tugOfWar,
    seconds: { approach: 0.7, taut: 0.6, relax: 0.6 },
    heaves: [{ pullSeconds: 0.7, stepSeconds: 0.6 }, { pullSeconds: 0.7, stepSeconds: 0.6 }],
    pullers: [puller("a", -1, 27, 25), puller("b", 1, 3, 5)],
  });
}

function escort() {
  return Collaboration.escortByElbowAndGuide({
    ...TIMING, guide: { performer: "b", action: "act" },
    guest: { performer: "a", action: "act" }, route: { target: world(0, 0, 1.8) },
    back: "upperBack", side: "right",
  });
}

function shield() {
  return Collaboration.blockAndShieldPartner({
    protector: { performer: "a", action: "act" },
    protected: { performer: "b", action: "act" },
    ...Collaboration.BLOCK_INTENSITIES.urgent, holdSeconds: 2, withdrawSeconds: 0.6,
    route: { target: world(0, 0, 0.1) },
    threat: world(0, 1.4, -2),
    arms: [{ side: "left", on: "hipLeft" }, { side: "right", on: "hipRight" }],
    retreat: { target: world(0, 0, 0.7, 180) },
    clutch: { side: "right", on: "shoulderRight" },
  });
}

import {
  AutoMovieArchetypeCookingPot,
  AutoMovieArchetypeCord,
  AutoMovieArchetypePlyoBox,
  AutoMovieArchetypeTable,
  AutoMovieArchetypeWall,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanCollaboration as Collaboration } from "../../../templates/interaction/social/AutoMovieMotionHumanCollaboration";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { actPromises as See } from "../internal/actPromises";
import { raisedLedge } from "../internal/raisedLedge";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { FACING, at, fixture, loose, withPartner, world } = socialActCase;

const LOCATION = here();
const TIMING = { approach: 0.7, hold: 2.5, withdraw: 0.6 } as const;

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const BACK_X: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
const BACK_Z: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

/** Work and protection done together: each performer plays a stated part. */
export function collaborationFeatures(): readonly IMotionFeatureCase[] {
  return [
    escorted("right"), escorted("left"), furnitureMove(), ropePull(), pullBack(), haulUp(),
    shielded("urgent"), shielded("calm"), bucketBrigade(),
  ];
}

/** The guest walks to the mark with the guide at the named side, a palm on the back and a hand on the elbow. */
function escorted(side: AutoMovieHumanSide): IMotionFeatureCase {
  const walking = See.during("walk", "release");
  const toSide = side === "left" ? X : BACK_X;
  return socialActCase({
    name: side === "right" ? "collaboration-escort" : "collaboration-escort-left",
    performers: withPartner(0.45 * toSide.x, 0, 0), order: ["walk", "release"],
    tracks: [["a", "act", () => escort(side)[0]], ["b", "act", () => escort(side)[1]]],
    seen: [
      See.holds("b", See.hand(side), "a", walking),
      See.meets(["b", side === "right" ? "palmLeft" : "palmRight"], ["a", "upperBack"], walking),
      See.past(See.joint("b", "hips"), See.joint("a", "hips"), toSide, walking),
      See.arrives("a", 0, WAY, See.at("release")),
      // The guide comes along the whole way.
      See.walks("b", "walk", "release", WAY - 0.1),
    ],
  });
}

/** A line of three, each to the right of the one before. */
const LINE: readonly IMotionFeatureCase.IPerformer[] = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: -0.7, y: 0, z: 0 } },
  { subject: "c", body: "m-average", at: { x: -1.4, y: 0, z: 0 } },
];

/** Metres of either pile's top above the floor. */
const PILE: number = 0.75;

/** Metres the pail goes down the line, from the source to its mark. */
const HAULED: number = 1.05;

/** Each person takes the pail from one neighbour, turned to them, and gives it to the other. */
function bucketBrigade(): IMotionFeatureCase {
  const moment = (subject: string, action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event", subject, action, event,
  });
  const given = [moment("a", "give-bucket-1", "offered"), moment("b", "give-bucket-2", "offered")] as const;
  const taken = [moment("b", "take-bucket-1", "taken"), moment("c", "take-bucket-2", "taken")] as const;
  // Whoever turns to the right brings the left shoulder ahead of the right one.
  const turned = (subject: string, to: AutoMovieHumanSide, instant: IMotionFeatureCase.IEvent): IMotionFeaturePromise => {
    const [ahead, behind] = to === "right" ? ["leftUpperArm", "rightUpperArm"] as const
      : ["rightUpperArm", "leftUpperArm"] as const;
    return See.past(See.joint(subject, ahead), See.joint(subject, behind), { x: 0, y: 0, z: 1 },
      See.at(instant), Tolerance.FILM_SITE);
  };
  const gone = (along: IAutoMovieVector3, metres: number): IMotionFeaturePromise => ({
    type: "travel", point: See.siteOf("bucket", "leftHandle"), along,
    from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
    minimum: metres - Tolerance.FILM_SITE, maximum: metres + Tolerance.FILM_SITE,
  });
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
          { performer: "a", hand: "right" },
          { performer: "b", hand: "left" },
          { performer: "c", hand: "left" },
        ],
        items: [{
          prop: "bucket", handles: ["leftHandle", "rightHandle"],
          target: { to: { x: -0.2 - HAULED, y: PILE, z: 0.4 }, yaw: 0 },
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
    promises: [
      { type: "order", instants: [given[0], moment("a", "give-bucket-1", "offerEnd"), taken[0], given[1], taken[1]] },
      // The pail is in the hands of each of them in turn.
      See.carries("a", "bucket", See.at(given[0])),
      See.carries("b", "bucket", { type: "between", from: taken[0], to: given[1] }),
      See.carries("c", "bucket", See.at(taken[1])),
      turned("a", "right", given[0]), turned("b", "left", given[0]),
      turned("b", "right", given[1]), turned("c", "left", given[1]),
      // It ends on its mark, as high as it stood on the source.
      gone(BACK_X, HAULED), gone(See.UP, 0), gone({ x: 0, y: 0, z: 1 }, 0),
    ],
  };
}

/** Metres between a carrier and the middle of the table, along the way. */
const CARRIER: number = 0.75;

/** The doorway and the table's marks along `X`, metres, its top and the least height it is carried at. */
const DOOR = { at: 1.5, clear: 0.95 } as const;
const TABLE = { height: 0.75, length: 0.8, depth: 0.8, lifted: 0.12, tilt: 15, to: 2.6 } as const;

/**
 * Two people carry a table lengthwise through a doorway, the leader going backward, tilted
 * where it passes the jambs, and set it down beyond.
 */
function furnitureMove(): IMotionFeatureCase {
  const HANDS = ["leftHand", "rightHand"] as const;
  return socialActCase({
    name: "collaboration-furniture-move",
    performers: [
      { subject: "a", body: "m-average", at: { x: CARRIER, y: 0, z: 0 }, yaw: -90 },
      { subject: "b", body: "m-average", at: { x: -CARRIER, y: 0, z: 0 }, yaw: 90 },
    ],
    order: ["gripped", "lifted", "doorway", "arrived", "set"],
    opening: [],
    props: [
      loose("table", AutoMovieArchetypeTable.create({
        location: LOCATION, kind: "dining", height: TABLE.height, length: TABLE.length, depth: TABLE.depth, mass: 20,
      }, 1), at(0, 0, 0)),
      jamb("jambLeft", -1), jamb("jambRight", 1),
    ],
    tracks: [["a", "act", () => furniture()[0]], ["b", "act", () => furniture()[1]]],
    seen: [
      // Four hands are on it from the lift to the set-down.
      ...["a", "b"].flatMap((subject) => HANDS.map((part): IMotionFeaturePromise => ({
        type: "contact", subject, part, kind: "grip", with: "table", open: true, during: See.during("gripped", "set"),
      }))),
      ...["a", "b"].flatMap((subject) => [
        ...See.crouches(subject, Collaboration.FURNITURE_SQUAT.kneeDegrees, See.at("gripped", "set")),
      ]),
      See.meets(See.siteOf("table", "top"), See.world(0, TABLE.height + TABLE.lifted, 0), See.at("lifted")),
      // One long edge is the higher one between the jambs.
      See.past(See.siteOf("table", "back"), See.siteOf("table", "front"), See.UP, See.at("doorway"), TABLE.depth / 5),
      // Both long edges are between the jambs there.
      ...["back", "front"].flatMap((edge) => ([1, -1] as const).map((side) => See.past(
        See.world(0, 0, side * DOOR.clear / 2), See.siteOf("table", edge), { x: 0, y: 0, z: side }, See.at("doorway"),
      ))),
      See.meets(See.siteOf("table", "top"), See.world(TABLE.to, TABLE.height, 0), See.at("set")),
      See.arrives("a", TABLE.to + CARRIER, 0, See.at("arrived")),
      See.arrives("b", TABLE.to - CARRIER, 0, See.at("arrived")),
    ],
  });
}

/** One side of the doorway across the way. */
function jamb(id: string, side: 1 | -1): IAutoMovieMotionPerformance.IProp {
  const LENGTH: number = 1;
  return fixture(id, AutoMovieArchetypeWall.create({
    location: LOCATION, id, kind: "full", height: 2.1, length: LENGTH, thickness: 0.1, mass: 250,
  }), at(DOOR.at, 0, side * (DOOR.clear + LENGTH) / 2, 90));
}

function furniture() {
  const stands = (x: number, y: number): IAutoMovieMotionFrameTargetWorld => world(x, y, 0);
  /** The table turned about the middle of its top. */
  const tilted = (x: number, y: number, degrees: number): IAutoMovieMotionFrameTargetWorld => {
    const angle = degrees * Math.PI / 180;
    return world(x, y + TABLE.height * (1 - Math.cos(angle)), -TABLE.height * Math.sin(angle), degrees, X);
  };
  const route = (x: number) => ({ target: world(x, 0, 0), facing: "entry" as const });
  return Collaboration.twoPersonFurnitureMove({
    leader: { performer: "a", action: "act" }, follower: { performer: "b", action: "act" }, prop: "table",
    holds: {
      leader: { left: "frontLeftLift", right: "rearLeftLift" },
      follower: { left: "rearRightLift", right: "frontRightLift" },
    },
    routes: { leader: route(TABLE.to + CARRIER), follower: route(TABLE.to - CARRIER) },
    frame: world(0, 0, 0),
    poses: {
      rest: stands(0, 0), lifted: stands(0, TABLE.lifted),
      arrived: stands(TABLE.to, TABLE.lifted), set: stands(TABLE.to, 0),
    },
    doorway: {
      marks: { leader: world(DOOR.at + CARRIER, 0, 0), follower: world(DOOR.at - CARRIER, 0, 0) },
      pose: tilted(DOOR.at, TABLE.lifted, TABLE.tilt), seconds: 2,
    },
    glance: world(TABLE.to + 1.5, 1, 0),
    squat: Collaboration.FURNITURE_SQUAT,
    seconds: { approach: 1.2, lift: 1.2, carry: 2.6, lower: 1.2, rise: 1 },
  });
}

/** The first team wins: both keep the rope in their hands and the other side comes along. */
function ropePull(): IMotionFeatureCase {
  const { crouch } = Collaboration.PULLING_STANCES.tugOfWar;
  const pulling = See.during("taken", "won");
  return socialActCase({
    name: "collaboration-pull-rescue", performers: ROPE_ENDS,
    order: ["taken", "pull1", "step1", "pull2", "step2", "won"],
    props: [parapet(), rope()],
    tracks: [["a", "act", () => tugOfWar()[0]!], ["b", "act", () => tugOfWar()[1]!]],
    seen: [
      ...["a", "b"].flatMap((subject) => [
        See.holds(subject, "leftHand", "rope", pulling), See.holds(subject, "rightHand", "rope", pulling),
        ...See.crouches(subject, crouch.kneeDegrees, See.at("pull1", "pull2", "won")),
      ]),
      // Each leans away from the other, whom they face.
      See.leansTo("a", BACK_X, See.at("pull1", "pull2", "won")),
      See.leansTo("b", X, See.at("pull1", "pull2", "won")),
      // Both heaves together draw the winner's hands and the loser's feet this far.
      ...[See.point(["a", "palmLeft"]), See.joint("b", "leftFoot"), See.joint("b", "rightFoot")]
        .map((point): IMotionFeaturePromise => ({
          type: "travel", point, along: BACK_X, from: See.event("pull1"), to: See.event("won"),
          minimum: 2 * HEAVE - Tolerance.FILM_SITE,
        })),
    ],
  });
}

/** Metres that the partner stands from the rescuer and comes back in the pull. */
const DANGER = { stands: 0.9, comes: 0.35 } as const;

/** Somebody at the brink is grasped by the arm, yanked back and caught in the back. */
function pullBack(): IMotionFeatureCase {
  const held = See.during("grasped", "relax");
  return socialActCase({
    name: "collaboration-pull-back", performers: withPartner(0, DANGER.stands, 0),
    order: ["grasped", "yanked", "caught", "relax"],
    tracks: [["a", "act", () => pulledBack()[0]!], ["b", "act", () => pulledBack()[1]!]],
    seen: [
      See.holds("a", "rightHand", "b", held),
      // The rescuer lunges out and goes back again.
      { type: "travel", point: See.joint("a", "rightFoot"), along: BACK_Z, from: See.event("start"),
        to: See.event("grasped"), maximum: -LUNGE + Tolerance.FILM_SITE },
      { type: "travel", point: See.joint("b", "hips"), along: BACK_Z, from: See.event("yanked"),
        to: See.event("caught"), minimum: DANGER.comes - 0.05 },
      See.arrives("b", 0, DANGER.stands - DANGER.comes, See.at("caught")),
      See.meets(["a", "palmLeft"], ["b", "backLeft"], See.during("caught", "relax")),
      See.leansTo("a", BACK_Z, See.at(See.between("caught", "relax", 0.5))),
    ],
  });
}

/** Metres of the lunging foot. */
const LUNGE: number = 0.4;

function pulledBack(): readonly IAutoMovieMotionHumanPlay[] {
  const HIP: number = -0.1;
  return Collaboration.tugOfWarAndPullRescue({
    mode: "pullBackRescue",
    rescuer: { performer: "a", action: "act" }, partner: { performer: "b", action: "act" },
    side: "right", grasped: "upperArmRight", caught: "backLeft",
    lunge: { side: "right", to: world(HIP, 0, LUNGE), back: world(HIP, 0, 0) },
    stumble: { target: world(0, 0, DANGER.stands - DANGER.comes) },
    crouch: { kneeDegrees: 35, pitchDegrees: 0 }, leanDegrees: 12,
    seconds: { lunge: 0.7, grasp: 0.2, yank: 0.8, hold: 1, release: 0.6 },
  });
}

/** Somebody who hangs from an edge is hauled up by the wrist and ends standing on top. */
function haulUp(): IMotionFeatureCase {
  const { height } = raisedLedge.GYM_BAR;
  const locked = See.during("locked", "stood");
  const { crouch } = Collaboration.PULLING_STANCES.haulUp;
  const BESIDE_EDGE: number = 0.45;
  return socialActCase({
    name: "collaboration-haul-up",
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: BESIDE_EDGE, y: height, z: 0.4 }, yaw: 180 },
    ],
    order: ["offered", "locked", "heave1", "heave2", "kneeUp", "footUp", "stood"],
    props: [raisedLedge.pipe(), raisedLedge.landing(), face()],
    tracks: [
      ["a", "act", () => hauled()[1]!, [
        AutoMovieMotionHumanBar.pullUp({ ...raisedLedge.STAY, bar: raisedLedge.RIM, count: 1 }),
      ]],
      ["b", "act", () => hauled()[0]!],
    ],
    seen: [
      // They hold each other's wrists while the other hand stays on the edge.
      See.holds("a", "leftHand", "b", locked), See.holds("b", "leftHand", "a", locked),
      See.holds("a", "rightHand", raisedLedge.PIPE, See.during("offered", "kneeUp")),
      ...See.crouches("b", crouch.kneeDegrees, See.at("heave2", "kneeUp")),
      // The climber goes from below the edge to the landing's floor.
      See.past(See.world(0, height, 0), See.joint("a", "hips"), See.UP, See.at("offered")),
      { type: "height", bones: ["leftFoot", "rightFoot"], during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        minimum: height - Tolerance.FILM_SITE, maximum: height + Tolerance.FILM_SITE },
      { type: "end", base: "standing" },
    ],
  });
}

/** Metres of the wall under the landing from the pipe. */
const FACE: number = 0.3;

function face(): IAutoMovieMotionPerformance.IProp {
  const THICK: number = 0.3;
  return fixture("face", AutoMovieArchetypeWall.create({
    location: LOCATION, id: "face", kind: "full", height: raisedLedge.GYM_BAR.height - 0.2, length: 2, thickness: THICK, mass: 2600,
  }), at(0, 0, FACE + THICK / 2, 180));
}

function hauled(): readonly IAutoMovieMotionHumanPlay[] {
  // A sole flat on the wall, its toes up.
  const foothold = (x: number, y: number) => world(x, y, FACE, -90, X);
  return Collaboration.tugOfWarAndPullRescue({
    mode: "haulUpFromLedge",
    rescuer: { performer: "b", action: "act" }, climber: { performer: "a", action: "act" }, side: "left",
    edge: raisedLedge.grips(),
    wall: { left: foothold(0.12, 0.7), right: foothold(-0.12, 0.8) },
    knee: { side: "right", on: raisedLedge.onTop(-0.15, 0.2) },
    top: { left: raisedLedge.onTop(0.05, 0.35), right: raisedLedge.onTop(-0.2, 0.35) },
    heaves: [0.8, 0.8], stance: Collaboration.PULLING_STANCES.haulUp,
    seconds: { approach: 0.8, offer: 0.6, locked: 0.4, knee: 0.7, rise: 0.8, release: 0.8 },
  });
}

/** The protector stands between the threat and the partner, who is held behind and holds on. */
function shielded(intensity: "urgent" | "calm"): IMotionFeatureCase {
  const held = See.during("ready", "relax");
  const calm = intensity === "calm";
  return socialActCase({
    name: calm ? "collaboration-shield-calm" : "collaboration-shield", performers: FACING, order: ["ready", "relax"],
    tracks: [["a", "act", () => shield(intensity)[0]], ["b", "act", () => shield(intensity)[1]]],
    seen: [
      // The threat lies toward -Z: the protector has turned round to it and stands before the partner.
      See.past(["a", "sternum"], ["a", "upperBack"], BACK_Z, held),
      See.past(["a", "upperBack"], ["b", "sternum"], BACK_Z, held),
      ...See.watches("a", See.world(THREAT.x, THREAT.y, THREAT.z), See.at("ready", "relax")),
      ...See.watches("b", See.world(THREAT.x, THREAT.y, THREAT.z), See.at("ready", "relax")),
      ...See.crouches("a", Collaboration.BLOCK_INTENSITIES[intensity].kneeDegrees, See.at("ready", "relax")),
      See.meets(["a", "palmLeft"], ["b", "hipLeft"], held),
      See.meets(["a", "palmRight"], ["b", "hipRight"], held),
      See.meets(["b", "palmRight"], ["a", "shoulderRight"], held),
      // The partner, who faces the threat as well, looks out past the protector's right.
      ...(calm ? [See.leansTo("b", X, See.at(See.between("ready", "relax", 0.5)))] : []),
    ],
  });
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

/** Metres the rope comes in a heave. */
const HEAVE: number = 0.1;

/** The first puller wins: the rope and the second puller come to that side. */
function tugOfWar(): readonly IAutoMovieMotionHumanPlay[] {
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
        hands: hands(-n * HEAVE, 0.08),
        soles: {
          left: sole(-n * HEAVE, side * (0.1 - MARK.z)),
          right: sole(-n * HEAVE, side * (-0.1 - MARK.z)),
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

/** Metres the guest walks. */
const WAY: number = 1.8;

function escort(side: AutoMovieHumanSide) {
  return Collaboration.escortByElbowAndGuide({
    ...TIMING, guide: { performer: "b", action: "act" },
    guest: { performer: "a", action: "act" }, route: { target: world(0, 0, WAY) },
    back: "upperBack", side,
  });
}

/** Where the threat is, metres. */
const THREAT: IAutoMovieVector3 = { x: 0, y: 1.4, z: -2 };

function shield(intensity: "urgent" | "calm") {
  return Collaboration.blockAndShieldPartner({
    protector: { performer: "a", action: "act" },
    protected: { performer: "b", action: "act" },
    ...Collaboration.BLOCK_INTENSITIES[intensity], holdSeconds: 2, withdrawSeconds: 0.6,
    route: { target: world(0, 0, 0.1) },
    threat: world(THREAT.x, THREAT.y, THREAT.z),
    arms: [{ side: "left", on: "hipLeft" }, { side: "right", on: "hipRight" }],
    retreat: { target: world(0, 0, 0.7, 180) },
    clutch: { side: "right", on: "shoulderRight" },
    ...(intensity === "calm" ? { peek: { side: "right" as const, degrees: 15 } } : {}),
  });
}

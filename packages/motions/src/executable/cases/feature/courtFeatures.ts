import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The skills of a basketball court from their names alone. A shooter holding the ball in
 * either hand springs, sends it off high in the jump with the palm behind it while the
 * other palm guides it, and the ball comes to the rim. A rebound closes both hands high
 * overhead and pulls them under the chin. A pass leaves two long arms from the chest and
 * comes to its mark. Two hands lie on a rim in their own places. A contest, a box-out, a ready stance, a dribble with either hand and
 * a guard who keeps the line to the basket show what their names say, over soles that
 * stay.
 */
export function courtFeatures(): readonly IMotionFeatureCase[] {
  return [
    dribble("right"),
    dribble("left"),
    shot("court-jump-shot", "jumpShot", "right"),
    shot("court-jump-shot-left", "jumpShot", "left"),
    shot("court-layup", "layup", "right"),
    shot("court-layup-left", "layup", "left"),
    rebound(),
    chestPass(),
    contest(),
    boxOut(),
    ready(),
    rim("court-rim-hand", { left: { count: 2, meets: 0.375 }, right: { count: 1, meets: 0.25 } }),
    rim("court-rim-pair", { left: { count: 2, meets: 0.375 }, right: { count: 2, meets: 0.125 } }),
    // Wide apart, near the two sides of the ring.
    rim("court-rim-own", { left: { count: 2, share: 0.45, meets: 0.45 }, right: { count: 2, share: 0.05, meets: 0.05 } }),
    guard(),
  ];
}

const END: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
const START: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BALL: IMotionFeaturePoint = { type: "root", subject: THROW_CASE_BALL.id };
const PALMS = { left: { type: "socket", socket: "palmLeft" }, right: { type: "socket", socket: "palmRight" } } as const;
const CROWN: IMotionFeaturePoint = { type: "region", region: "crown" };
const ARM = ["upperArm", "forearm"] as const;
const { FILM_SITE, FILM_SLIP } = AutoMovieGeometryFilmToleranceOperations;

/** Metres a palm may stand off the ball's skin. */
const SKIN = 0.015;

/** One action of the one player. */
function plays(id: string, play: IAutoMovieMotionHumanPlay): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a").play({ id, location: here(), ...play });
}

/** A rebound off the board from quiet standing. */
function rebound(): IMotionFeatureCase {
  return {
    name: "court-rebound",
    location: here(),
    performers: [PERFORMER],
    composition: plays("rebound", AutoMovieMotionHumanCourt.rebound({ at: BOARD })),
    promises: [
      { type: "order", instants: ["gather", "takeoff", "grab", END] },
      ...airborne("grab"),
      ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
        // The hands close high over the head and come down under the chin.
        { type: "past", point: PALMS[side], of: CROWN, along: UP, minimum: 0.4, per: { measures: ARM }, during: { type: "at", instants: ["grab"] } },
        {
          type: "past", point: PALMS[side], of: { type: "region", region: "chin" }, along: UP, maximum: 0,
          during: { type: "at", instants: [END] },
        },
        { type: "faces", point: PALMS[side], toward: { x: side === "left" ? -1 : 1, y: 0, z: 0 }, maximum: 35, during: { type: "at", instants: ["grab"] } },
      ]),
      // Room for a ball of the size of a head stays between them.
      {
        type: "apart", a: PALMS.left, b: PALMS.right, minimum: 1.8, maximum: 2.8, per: { measures: ["headRadius"] },
        during: { type: "at", instants: ["grab", END] },
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A pass from the chest to a mark some metres ahead. */
function chestPass(): IMotionFeatureCase {
  const flight = 0.45;
  const both = ["left", "right"] as const;
  return {
    name: "court-chest-pass",
    location: here(),
    performers: [PERFORMER],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    composition: plays("chestPass", AutoMovieMotionHumanCourt.chestPass({ prop: THROW_CASE_BALL.id, at: PASSED, flightDuration: flight })),
    promises: [
      { type: "order", instants: ["ready", "release", "relax", END] },
      // Both palms lie on the ball until it leaves.
      ...both.map((side): IMotionFeaturePromise => ({
        type: "apart", a: PALMS[side], b: BALL, minimum: THROW_CASE_SPHERE.radius - SKIN, maximum: THROW_CASE_SPHERE.radius + SKIN,
        during: { type: "at", instants: ["ready", "release"] },
      })),
      // The bent arms are long as it leaves.
      ...both.flatMap((side): readonly IMotionFeaturePromise[] => {
        const shoulder: IMotionFeaturePoint = { type: "joint", bone: side === "left" ? "leftUpperArm" : "rightUpperArm" };
        return [
          { type: "apart", a: PALMS[side], b: shoulder, maximum: 0.7, per: { measures: ARM }, during: { type: "at", instants: ["ready"] } },
          { type: "apart", a: PALMS[side], b: shoulder, minimum: 0.8, per: { measures: ARM }, during: { type: "at", instants: ["release"] } },
        ];
      }),
      { type: "meet", a: BALL, b: { type: "world", point: PASSED }, within: 0.03, during: { type: "at", instants: [{ type: "after", of: "release", seconds: flight }] } },
      { type: "contact", part: "rightHand", with: THROW_CASE_BALL.id, open: false, during: { type: "at", instants: ["relax"] } },
      ...planted("ready", "relax"),
    ],
  };
}

/** Both palms raised against a shot. */
function contest(): IMotionFeatureCase {
  return {
    name: "court-high-hand-contest",
    location: here(),
    performers: [PERFORMER],
    composition: plays("contest", AutoMovieMotionHumanCourt.highHandContest({ at: BOARD })),
    promises: [
      { type: "order", instants: ["ready", "stroke", "strokeEnd", "relax"] },
      ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
        {
          type: "past", point: PALMS[side], of: CROWN, along: UP, minimum: 0.2, per: { measures: ARM },
          during: { type: "between", from: "stroke", to: "relax" },
        },
        { type: "faces", point: PALMS[side], toward: AHEAD, maximum: 35, during: { type: "at", instants: ["stroke", "relax"] } },
        { type: "travel", point: PALMS[side], from: START, to: END, maximum: FILM_SITE },
      ]),
      ...planted(START, END),
    ],
  };
}

/** A wide seal that is held and rises again. */
function boxOut(): IMotionFeatureCase {
  return {
    name: "court-box-out",
    location: here(),
    performers: [PERFORMER],
    composition: plays("boxOut", AutoMovieMotionHumanCourt.boxOut({ hold: 0.5 })),
    promises: [
      { type: "order", instants: ["ready", "relax"] },
      { type: "last", from: "ready", to: "relax", minimum: 0.49, maximum: 0.51 },
      sinks("ready", 0.1),
      sinks("relax", 0.1),
      { type: "travel", point: { type: "joint", bone: "hips" }, from: START, to: END, measure: "height", minimum: -FILM_SITE, maximum: FILM_SITE },
      // The arms are wider than the shoulders on either side.
      {
        type: "apart", a: PALMS.left, b: PALMS.right, minimum: 2.6, per: { measures: ["shoulderHalfWidth"] },
        during: { type: "between", from: "ready", to: "relax" },
      },
      ...planted("ready", "relax"),
    ],
  };
}

/** Palms on a low rim: each where it belongs alone or in a pair, or where the author puts it. */
function rim(name: string, hands: Record<AutoMovieHumanSide, { count: 1 | 2; share?: number; meets: number }>): IMotionFeatureCase {
  const radius = 0.225;
  const centre: IAutoMovieVector3 = { x: 0, y: 1.5, z: 0.55 };
  // The hoop is turned to the player, so its front looks toward them and its +X to their right.
  const edge = (turns: number): IAutoMovieVector3 => ({
    x: centre.x - radius * Math.cos(2 * Math.PI * turns), y: centre.y, z: centre.z - radius * Math.sin(2 * Math.PI * turns),
  });
  const on = (side: AutoMovieHumanSide, point: IAutoMovieVector3): IMotionFeaturePromise => ({
    type: "meet", a: PALMS[side], b: { type: "world", point }, within: 0.02,
    during: { type: "between", from: "ready", to: "relax" },
  });
  return {
    name,
    location: here(),
    performers: [PERFORMER],
    props: [rigidCaptureProp(
      // The front of the hoop faces the player.
      { id: "hoop", location: here(), frame: { position: centre, rotation: { x: 0, y: 1, z: 0, w: 0 } }, points: {} },
      "court-hoop",
      { mass: 10, centerOfMass: null },
      [{
        id: "bracket", kind: "capsule", material: "steel", radius: 0.03, halfLength: 0.1,
        transform: { position: { x: 0, y: 0, z: -0.35 }, rotation: AutoMovieGeometryQuaternion.identity() },
      }],
      [{ id: "rimOpening", kind: "circular-aperture", extent: null, frame: AutoMovieGeometryTransform.identity() }],
    )],
    composition: plays("rim", AutoMovieMotionHumanCourt.boxOut({
      hold: 0.5,
      hands: {
        left: AutoMovieMotionHumanCourt.rimHand("hoop", radius, "left", hands.left.count, hands.left.share),
        right: AutoMovieMotionHumanCourt.rimHand("hoop", radius, "right", hands.right.count, hands.right.share),
      },
    })),
    promises: [
      { type: "order", instants: ["ready", "relax"] },
      on("right", edge(hands.right.meets)),
      on("left", edge(hands.left.meets)),
      ...planted("ready", "relax"),
    ],
  };
}

/** A ready stance that stays low to the end. */
function ready(): IMotionFeatureCase {
  return {
    name: "court-ready",
    location: here(),
    performers: [PERFORMER],
    composition: plays("ready", AutoMovieMotionHumanCourt.ready({ relax: 0, hold: 0.6 })),
    promises: [
      { type: "order", instants: ["ready", "relax"] },
      sinks("ready", 0.06),
      sinks(END, 0.06),
      // The hands wait ahead of the chest.
      ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
        type: "past", point: PALMS[side], of: { type: "region", region: "sternum" }, along: AHEAD, minimum: 0.15, per: { measures: ARM },
        during: { type: "between", from: "ready", to: END },
      })),
      ...planted("ready", END),
    ],
  };
}

/** A defender who keeps between a driving attacker and the basket. */
function guard(): IMotionFeatureCase {
  return {
    name: "court-guard",
    location: here(),
    performers: [PERFORMER, { subject: "b", body: "m-average", at: ATTACKER, yaw: 180 }],
    composition: AutoMovieMotionHumanChain.together([
      {
        chain: AutoMovieMotionHumanChain.subject("b"),
        playing: {
          id: "drive", location: here(),
          ...AutoMovieMotionHumanGait.walk({ to: DRIVE, steps: { lead: "right", length: 0.6, period: 0.55, swing: 0.4, lift: 0.06 } }),
        },
      },
      {
        chain: AutoMovieMotionHumanChain.subject("a"),
        playing: {
          id: "guard", location: here(),
          ...AutoMovieMotionHumanCourt.guard({
            opponent: "b", gap: GAP, guarding: 2.2,
            protect: { type: "world", transform: { position: BASKET, rotation: AutoMovieGeometryQuaternion.identity() } },
          }),
        },
      },
    ] as const),
    promises: [
      // Settled, the defender stands the requested gap from the attacker, on the way to the basket.
      {
        type: "apart", a: HIPS.a, b: HIPS.b, during: { type: "at", instants: [END] }, on: "floor",
        minimum: GAP - FILM_SITE, maximum: GAP + FILM_SITE,
      },
      {
        type: "past", point: HIPS.a, of: HIPS.b, along: unit(DRIVE, BASKET), as: "share", minimum: 0.97,
        during: { type: "at", instants: [END] },
      },
      // The defender's chest stays turned to the attacker.
      { type: "aim", subject: "a", bone: "chest", at: HIPS.b, maximum: 35, during: { type: "at", instants: [END] } },
    ],
  };
}

const HIPS = {
  a: { type: "joint", subject: "a", bone: "hips" }, b: { type: "joint", subject: "b", bone: "hips" },
} as const;

/** The level direction from one place to another. */
function unit(from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3 {
  const x = to.x - from.x, z = to.z - from.z, length = Math.hypot(x, z);
  return { x: x / length, y: 0, z: z / length };
}

/** The hips sit lower at an instant than where they entered, by a share of the stature. */
function sinks(to: IMotionFeatureCase.Instant, share: number): IMotionFeaturePromise {
  return {
    type: "travel", point: { type: "joint", bone: "hips" }, from: START, to, measure: "height",
    maximum: -share, per: { measures: ["stature"] },
  };
}

/** Both soles stay where they stand between two instants. */
function planted(from: IMotionFeatureCase.Instant, to: IMotionFeatureCase.Instant): readonly IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map((socket): IMotionFeaturePromise => ({
    type: "travel", point: { type: "socket", socket }, from, to, measure: "floor", maximum: FILM_SLIP,
  }));
}

/** Both soles are well off the floor, by a fifth of a leg at least. */
function airborne(at: IMotionFeatureCase.Instant): readonly IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map((socket): IMotionFeaturePromise => ({
    type: "travel", point: { type: "socket", socket }, from: START, to: at, measure: "height",
    minimum: 0.2, per: { measures: ["thigh", "shank"] },
  }));
}

/** The case's ball in one hand. */
function heldIn(side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return { ...THROW_CASE_BALL, held: { subject: "a", side, site: "grip" } };
}

/**
 * Two bounces of the held ball: each push rides the ball down by a fifth of the hips'
 * height before letting it go, the floor returns it to the palm for the next push, and
 * the hand holds the last rebound.
 */
function dribble(side: AutoMovieHumanSide): IMotionFeatureCase {
  const held = (event: string): IMotionFeaturePromise => ({
    type: "contact", part: `${side}Hand`, with: THROW_CASE_BALL.id, open: true, during: { type: "at", instants: [event] },
  });
  return {
    name: `court-dribble${side === "left" ? "-left" : ""}`,
    location: here(),
    performers: [PERFORMER],
    props: [heldIn(side)],
    solids: { ball: [THROW_CASE_SPHERE] },
    composition: plays("dribble", AutoMovieMotionHumanCourt.dribble({ ball: THROW_CASE_BALL.id, hand: side, count: 2 })),
    promises: [
      { type: "order", instants: ["push1", "release1", "push2", "release2", "held"] },
      { type: "last", from: "push1", to: "push2", minimum: 0.79, maximum: 0.81 },
      held("push1"), held("push2"), held("held"),
      ...["1", "2"].map((n): IMotionFeaturePromise => ({
        type: "travel", point: BALL, from: "push" + n, to: "release" + n, measure: "height",
        minimum: -0.22, maximum: -0.18, per: { measures: ["hipHeight"] },
      })),
      // Between two pushes the ball turns upward once, and never sinks into the floor.
      {
        type: "extreme", point: BALL, along: UP, which: "lowest",
        instants: [{ type: "after", of: "release1", seconds: 0.25 }], within: 0.24,
      },
      {
        type: "past", point: BALL, of: { type: "world", point: { x: 0, y: 0, z: 0 } }, along: UP,
        minimum: THROW_CASE_SPHERE.radius - SKIN, during: { type: "between", from: START, to: END },
      },
      // It is dribbled on the side of the hand.
      {
        type: "past", point: BALL, of: { type: "joint", bone: "hips" }, along: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
        minimum: 0.8, per: { measures: ["shoulderHalfWidth"] }, during: { type: "at", instants: ["push1", "push2"] },
      },
      ...planted(START, END),
    ],
  };
}

/** One shot at the rim from quiet standing with the ball in one hand. */
function shot(name: string, action: "jumpShot" | "layup", side: AutoMovieHumanSide): IMotionFeatureCase {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const far = action === "jumpShot";
  const rim: IAutoMovieVector3 = { x: 0, y: 3.05, z: far ? 4 : 1.2 };
  const flight = far ? 0.85 : 0.65;
  const shared = {
    prop: THROW_CASE_BALL.id, at: rim,
    aim: {
      type: "target", duration: flight, tolerance: 0,
      target: { type: "world", transform: { position: rim, rotation: AutoMovieGeometryQuaternion.identity() } },
    },
  } as const;
  const palm = PALMS[side];
  const touching = (instants: readonly string[]): IMotionFeaturePromise => ({
    type: "apart", a: PALMS[other], b: BALL, minimum: THROW_CASE_SPHERE.radius - SKIN, maximum: THROW_CASE_SPHERE.radius + SKIN,
    during: { type: "at", instants },
  });
  return {
    name,
    location: here(),
    performers: [PERFORMER],
    props: [heldIn(side)],
    solids: { ball: [THROW_CASE_SPHERE] },
    composition: plays(action, action === "jumpShot"
      ? AutoMovieMotionHumanCourt.jumpShot(shared)
      : AutoMovieMotionHumanCourt.layup({ ...shared, feet: other })),
    promises: [
      { type: "order", instants: ["gather", "takeoff", "release", "follow", END] },
      ...airborne("release"),
      // The palm is over the head and behind the ball as it leaves, and turns over after it.
      { type: "past", point: palm, of: CROWN, along: UP, minimum: 0.2, per: { measures: ARM }, during: { type: "at", instants: ["release"] } },
      { type: "past", point: palm, of: PALMS[other], along: UP, minimum: 0, during: { type: "at", instants: ["follow"] } },
      { type: "faces", point: palm, toward: AHEAD, maximum: far ? 35 : 45, during: { type: "at", instants: ["release"] } },
      ...(far ? [
        { type: "faces", point: palm, toward: { x: 0, y: -0.57, z: 0.82 }, maximum: 35, during: { type: "at", instants: ["follow"] } } as const,
      ] : []),
      // The other palm guides the ball from its side.
      touching(far ? ["gather", "takeoff", "release"] : ["gather", "takeoff"]),
      {
        type: "past", point: PALMS[other], of: BALL, along: { y: 0, z: 0, x: other === "left" ? 1 : -1 }, as: "share", minimum: 0.8,
        during: { type: "at", instants: ["gather", "takeoff"] },
      },
      {
        type: "contact", part: `${side}Hand`, kind: "grip", with: THROW_CASE_BALL.id, open: false,
        during: { type: "at", instants: ["follow"] },
      },
      {
        type: "meet", a: BALL, b: { type: "world", point: rim }, within: 0.03,
        during: { type: "at", instants: [{ type: "after", of: "release", seconds: flight }] },
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A place above and just ahead of the player, from which a shot or a rebound comes. */
const BOARD: IAutoMovieVector3 = { x: 0, y: 2.7, z: 0.8 };

/** Chest height of the one who is passed to. */
const PASSED: IAutoMovieVector3 = { x: 0, y: 1.2, z: 3 };

/** The one player, or the defender. */
const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

/** The basket the defender protects, behind it. */
const BASKET: IAutoMovieVector3 = { x: 0, y: 0, z: -3 };

/** Where the attacker starts, facing the defender, and where it drives. */
const ATTACKER: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
const DRIVE: IAutoMovieVector3 = { x: 1, y: 0, z: 1.8 };

/** The requested separation from the attacker, metres. */
const GAP: number = 1;

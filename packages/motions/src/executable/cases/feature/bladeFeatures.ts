import { AutoMovieGeometryFilmToleranceOperations as Tolerance, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFencing as Fencing } from "../../../templates/activity/striking/AutoMovieMotionHumanFencing";
import { AutoMovieMotionHumanMelee as Melee } from "../../../templates/activity/striking/AutoMovieMotionHumanMelee";
import { AutoMovieMotionHumanStrike as Strike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { armed } from "../internal/armed";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { at, held } = armed;

/**
 * Every guard, cut, thrust and parry plays from its name alone: a guard points the blade the
 * way its name says, a cut brings the edge to its target from the side it is named after, a
 * thrust brings the point there straight ahead, and a parry stands the blade in the line it
 * closes. The author's own places play instead where they are given.
 *
 * The performer faces +Z, so the left is +X.
 */
export function bladeFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...GUARDS.map(guarding),
    // One guard after the other lifts the point.
    solo("blade-guard-low-then-high", "sword", (chain) => chain
      .play({ id: "low", location: here(), ...Fencing.guard({ blade: "sword", side: "right", guard: "low", hold: 0.5 }) })
      .play({ id: "high", location: here(), ...Fencing.guard({ blade: "sword", side: "right", guard: "high", hold: 0.5 }) }), [
      { type: "order", instants: [at("low"), at("high")] },
      { type: "travel", point: POINT, from: at("low"), to: at("high"), measure: "height", minimum: 0.4 },
      held("sword", at("high")),
    ]),
    // The author's own goal carries the blade's shoulder to a place of the film.
    solo("blade-guard-authored", "sword", one("guard", Fencing.guard({
      blade: "sword", side: "right", guard: "middle", goal: world(DISPLAY), raise: 0.45, hold: 0.55,
    })), [
      {
        type: "meet", a: { type: "root", subject: "sword" }, b: { type: "world", point: DISPLAY },
        during: { type: "between", from: at("guard"), to: at("guard", "end") },
      },
      held("sword", at("guard", "end")),
    ]),
    solo("blade-en-garde", "sword", one("guard", Strike.enGarde({ blade: "sword", side: "right", hold: 0.5 })), [
      points(at("guard"), AHEAD, 0.7),
      points(at("guard"), UP, 0.2),
      held("sword", { type: "film", bound: "end" }),
      { type: "end", base: "standing" },
    ]),
    ...LINES.map((from) => cutting(from, "right")),
    cutting("forehand", "left"),
    cutting("aboveBackhand", "left"),
    // With nobody there the edge goes by at the end of the arm, and so does a knife's or a fist.
    ...(["sword", "knife"] as const).map((id) => solo(`blade-cut-at-nobody-${id}`, id,
      one("cut", Fencing.cut({ blade: id, side: "right", from: "aboveForehand" })), [
        strokes("cut"),
        { type: "travel", point: { type: "site", prop: id, site: "edge" }, from: at("cut", "strokeStart"), to: at("cut"), along: DOWN, minimum: 0.1 },
        {
          type: "past", point: { type: "site", prop: id, site: "edge" }, of: CHEST, along: AHEAD,
          per: { measures: ["upperArm", "forearm"] }, minimum: 0.6, during: { type: "at", instants: [at("cut")] },
        },
        held(id, at("cut")),
      ])),
    {
      name: "blade-cut-of-the-bare-hand", location: here(), performers: [armed.PERFORMER],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a")
          .play({ id: "stand", location: here(), ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) })
          .play({ id: "cut", location: here(), ...Fencing.cut({ side: "left", from: "above" }) });
      },
      promises: [
        strokes("cut"),
        { type: "travel", point: FIST, from: at("cut", "strokeStart"), to: at("cut"), along: DOWN, minimum: 0.1 },
        {
          type: "past", point: FIST, of: CHEST, along: AHEAD, per: { measures: ["upperArm", "forearm"] }, minimum: 0.5,
          during: { type: "at", instants: [at("cut")] },
        },
      ],
    },
    // The author's own windup, way and swing.
    solo("blade-cut-authored", "sword", one("cut", Fencing.cut({
      blade: "sword", side: "right", from: "above", target: world(MARK), outcome: { type: "land" }, speed: 8,
      through: { x: 0, y: -1, z: 0 }, swing: 60, windup: { target: world({ x: -0.25, y: 1.55, z: 0.35 }) },
      windupSeconds: 0.35, delivery: 0.35, follow: 0.1, followSeconds: 0.15, recovery: 0.45,
    })), [
      strokes("cut"), meets(EDGE, MARK, "cut"),
      { type: "travel", point: EDGE, from: at("cut", "strokeStart"), to: at("cut"), along: DOWN, minimum: 0.1 },
      held("sword", at("cut")),
    ]),
    solo("blade-strike-cut", "sword", one("cut", Strike.cut({ blade: "sword", side: "right", target: world(MARK) })), [
      strokes("cut"), meets(EDGE, MARK, "cut"),
      { type: "travel", point: EDGE, from: at("cut", "strokeStart"), to: at("cut"), along: DOWN, minimum: 0.2 },
      held("sword", at("cut")),
    ]),
    // A partner's shoulder stops the edge.
    {
      name: "blade-cut-at-a-partner", location: here(), performers: [armed.PERFORMER, facing(1.15)],
      get props() { return [armed.prop("sword", armed.sword("sword"))]; },
      get composition() {
        return [
          one("cut", Fencing.cut({
            blade: "sword", side: "right", from: "aboveForehand", outcome: { type: "stop" },
            target: { type: "site", entity: "b", site: "shoulderLeft" },
          }))(armed.take("sword")),
          AutoMovieMotionHumanChain.subject("b"),
        ];
      },
      promises: [
        strokes("cut"),
        { type: "meet", a: EDGE, b: { type: "region", subject: "b", region: "shoulderLeft" }, during: { type: "at", instants: [at("cut")] } },
        held("sword", at("cut")),
      ],
    },
    ...(["right", "left"] as const).map((side) => solo(`blade-thrust-${side}`, "sword",
      one("thrust", Fencing.thrust({ blade: "sword", side, target: world(mirrored(FAR, side)) })), [
        meets(POINT, mirrored(FAR, side), "thrust"), points(at("thrust"), AHEAD, 0.9),
        { type: "travel", point: POINT, from: at("thrust"), to: at("thrust", "strokeEnd"), along: AHEAD, minimum: 0.03, maximum: 0.08 },
        held("sword", at("thrust"), side),
      ], side)),
    solo("blade-thrust-at-nobody", "sword", one("thrust", Fencing.thrust({ blade: "sword", side: "right" })), [
      points(at("thrust"), AHEAD, 0.9),
      {
        type: "past", point: GRIP, of: CHEST, along: AHEAD, per: { measures: ["upperArm", "forearm"] }, minimum: 0.6,
        during: { type: "at", instants: [at("thrust")] },
      },
      held("sword", at("thrust")),
    ]),
    // A feint shows half of the way and is taken back.
    solo("blade-thrust-feint", "sword", one("thrust", Fencing.thrust({
      blade: "sword", side: "right", target: world(FAR), outcome: { type: "feint", share: 0.5 },
    })), [
      {
        type: "apart", a: POINT, b: { type: "world", point: FAR }, minimum: 0.1,
        during: { type: "between", from: at("thrust", "start"), to: at("thrust", "end") },
      },
      held("sword", at("thrust", "end")),
    ]),
    // A stroke that a parry is to meet stops a forearm short.
    solo("blade-thrust-parried", "sword", one("thrust", Fencing.thrust({
      blade: "sword", side: "right", target: world(FAR), parried: true,
    })), [
      {
        type: "apart", a: POINT, b: { type: "world", point: FAR }, per: { measures: ["forearm"] }, minimum: 0.95, maximum: 1.05,
        during: { type: "at", instants: [at("thrust")] },
      },
      held("sword", at("thrust")),
    ]),
    // The front foot lands with the point. A step brings the rear foot after it and a lunge takes the front one back.
    ...(["step", "lunge"] as const).map((advance) => solo(`blade-thrust-with-a-${advance}`, "sword",
      one("thrust", Fencing.thrust({ blade: "sword", side: "right", target: world(FARTHER), advance, lead: "right" })), [
        meets(POINT, FARTHER, "thrust"),
        { type: "travel", point: SOLE.right, from: at("thrust", "start"), to: at("thrust"), along: AHEAD, minimum: 0.15 },
        { type: "travel", point: SOLE.left, from: at("thrust", "start"), to: at("thrust"), maximum: Tolerance.FILM_SLIP },
        advance === "step"
          ? { type: "travel", point: SOLE.left, from: at("thrust"), to: at("thrust", "end"), along: AHEAD, minimum: 0.15 }
          : { type: "travel", point: SOLE.right, from: at("thrust", "start"), to: at("thrust", "end"), maximum: Tolerance.FILM_SITE },
        { type: "end", base: "standing" },
      ])),
    ...([undefined, 0.6] as const).map((travel) => solo(`blade-lunge${travel === undefined ? "" : "-authored"}`, "sword",
      one("lunge", Strike.lunge({
        blade: "sword", side: "right", lead: "right", target: world(LUNGE), ...(travel === undefined ? {} : { travel }),
      })), [
        meets(POINT, LUNGE, "lunge"),
        { type: "travel", point: SOLE.right, from: at("lunge", "start"), to: at("lunge"), along: AHEAD, minimum: 0.45, maximum: 0.75 },
        { type: "travel", point: SOLE.right, from: at("lunge", "start"), to: at("lunge", "end"), maximum: Tolerance.FILM_SITE },
        held("sword", at("lunge")),
        { type: "end", base: "standing" },
      ])),
    ...PARRIES.map(closing),
    // The parry stands on, and the riposte leaves from it.
    solo("blade-bind-then-riposte", "sword", (chain) => chain
      .play({ id: "bind", location: here(), ...Strike.bind({ blade: "sword", side: "right", hold: 0.6 }) })
      .play({ id: "riposte", location: here(), ...Strike.riposte({ blade: "sword", side: "right", target: world(FAR) }) }), [
      { type: "travel", point: POINT, from: at("bind"), to: at("bind", "end"), maximum: Tolerance.FILM_SITE },
      { type: "last", from: at("bind"), to: at("bind", "end"), minimum: 0.59, maximum: 0.61 },
      meets(POINT, FAR, "riposte"),
      held("sword", at("riposte")),
    ]),
    duel(),
    {
      name: "blade-taken-unplaced", location: here(), performers: [armed.PERFORMER],
      get props() { return [armed.prop("sword", armed.sword("sword"))]; },
      get composition() {
        return one("taken", Strike.taken({ blade: "sword", side: "right", against: PARRY, until: PARRY }))(armed.take("sword"));
      },
      promises: [{ type: "refuse", axis: "against", value: "parry" }],
    },
    // A club and a knife, each along the line its name says.
    ...([
      ["club", "clubSwing", "strike", TO_LEFT, "grip"], ["club", "clubStrike", "strike", DOWN, "grip"],
      ["knife", "knifeSlash", "edge", TO_LEFT, "grip"], ["knife", "knifeBackslash", "edge", TO_RIGHT, "grip"],
      ["knife", "stabOverhand", "point", DOWN, "reverseGrip"], ["knife", "knifeStab", "point", AHEAD, "grip"],
    ] as const).map(([id, stroke, site, along, handle]) => solo(`blade-${stroke}`, id,
      one("stroke", Melee[stroke]({ blade: id, side: "right", target: world(NEAR) })), [
        strokes("stroke"),
        meets({ type: "site", prop: id, site }, NEAR, "stroke"),
        { type: "travel", point: { type: "site", prop: id, site }, from: at("stroke", "strokeStart"), to: at("stroke"), along, minimum: 0.1 },
        held(id, at("stroke")),
      ], "right", handle)),
    ...(["forward", "back", "left", "right"] as const).map((direction): IMotionFeatureCase => ({
      name: `blade-footwork-${direction}`, location: here(), performers: [armed.PERFORMER],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a")
          .play({ id: "stand", location: here(), ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) })
          .play({ id: "step", location: here(), ...Strike.stageBladeFootwork({ direction, lead: "left" }) });
      },
      promises: [
        { type: "order", instants: ["firstLift", "firstSettle", "followLift", "followSettle"].map((event) => at("step", event)) },
        ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
          type: "travel", point: SOLE[side], from: at("step", "start"), to: at("step", "end"), along: WAYS[direction],
          per: { measures: ["shoulderHalfWidth"] }, minimum: 1.05, maximum: 1.25,
        })),
        { type: "end", base: "standing" },
      ],
    })),
  ];
}

/** A guard, the way its blade points and where its hilt is against the shoulder, in arm lengths. */
interface IGuardRow {
  guard: IAutoMovieMotionHumanSwordGuard.Guard;
  side?: AutoMovieHumanSide;

  /** The least cosine between the blade and each of these ways. */
  blade: readonly (readonly [along: IAutoMovieVector3, minimum: number])[];
  hilt: { minimum: number; maximum: number };
}

function guarding({ guard, side = "right", blade, hilt }: IGuardRow): IMotionFeatureCase {
  const stands: IMotionFeatureCase.IBetween = { type: "between", from: at("guard"), to: at("guard", "end") };
  return solo(`blade-guard-${guard}-${side}`, "sword",
    one("guard", Fencing.guard({ blade: "sword", side, guard, hold: 0.5 })), [
      ...blade.map(([along, minimum]): IMotionFeaturePromise => ({ type: "past", point: POINT, of: GRIP, along, as: "share", minimum, during: stands })),
      {
        type: "past", point: GRIP, of: { type: "joint", subject: "a", bone: side === "left" ? "leftUpperArm" : "rightUpperArm" }, along: UP,
        per: { measures: ["upperArm", "forearm"] }, ...hilt, during: stands,
      },
      { type: "travel", point: POINT, from: at("guard"), to: at("guard", "end"), maximum: Tolerance.FILM_SITE },
      held("sword", at("guard", "end"), side),
    ], side);
}

/** The edge comes from the side the line is named after and meets the mark. */
function cutting(from: IAutoMovieMotionHumanSword.Line, side: AutoMovieHumanSide): IMotionFeatureCase {
  const [out, up] = CUTS[from];
  const size = Math.hypot(out, up);
  const source: IAutoMovieVector3 = { x: ((side === "left" ? 1 : -1) * out) / size, y: up / size, z: 0 };
  const mark = mirrored(MARK, side);
  return solo(`blade-cut-${from}-${side}`, "sword",
    one("cut", Fencing.cut({ blade: "sword", side, from, target: world(mark) })), [
      strokes("cut"), meets(EDGE, mark, "cut"),
      // The blade is swung back to that side and arrives pointing ahead.
      points(at("cut", "strokeStart"), source, 0.8), points(at("cut"), AHEAD, 0.9),
      {
        type: "travel", point: EDGE, from: at("cut", "strokeStart"), to: at("cut"),
        along: { x: -source.x, y: -source.y, z: 0 }, minimum: 0.2,
      },
      held("sword", at("cut"), side),
    ], side);
}

/** A drill parry: the blade stands up or hangs down in the line it closes. */
function closing([closes, side]: readonly [NonNullable<Strike.IParry["closes"]>, AutoMovieHumanSide]): IMotionFeatureCase {
  const during: IMotionFeatureCase.IBetween = { type: "between", from: at("parry"), to: at("parry", "end") };
  const away: 1 | -1 = (side === "left") === closes.endsWith("Outside") ? 1 : -1;
  return solo(`blade-parry-${closes}-${side}`, "sword", one("parry", Strike.parry({ blade: "sword", side, closes })), [
    { type: "order", instants: [at("parry", "strokeStart"), at("parry")] },
    { type: "past", point: POINT, of: GRIP, along: closes.startsWith("high") ? UP : DOWN, as: "share", minimum: 0.8, during },
    // The hilt is out before that side of the breast.
    { type: "past", point: GRIP, of: CHEST, along: { x: away, y: 0, z: 0 }, minimum: 0.03, during },
    { type: "past", point: GRIP, of: CHEST, along: AHEAD, minimum: 0.15, during },
    held("sword", at("parry", "end"), side),
  ], side);
}

/** A thrust that the partner's parry stops and takes, held on that blade until the parry ends. */
function duel(): IMotionFeatureCase {
  return {
    name: "blade-thrust-parried-and-taken", location: here(), performers: [armed.PERFORMER, facing(DUEL)],
    get props() { return [armed.prop("sword", armed.sword("sword")), rival()]; },
    get composition() {
      return [
        armed.take("sword")
          .play({
            id: "thrust", location: here(),
            ...Fencing.thrust({ blade: "sword", side: "right", target: { type: "site", entity: "b", site: "sternum" }, parried: true, taken: true }),
          })
          .play({ id: "taken", location: here(), ...Strike.taken({ blade: "sword", side: "right", against: PARRY, until: PARRY }) }),
        AutoMovieMotionHumanChain.subject("b")
          .play({
            id: "take", location: here(),
            ...AutoMovieMotionHumanHandling.pickUp({ prop: "rival", handle: "grip", hand: "right", lift: 0, reach: 0.35, gripClosed: 0 }),
          })
          .play({
            id: "parry", location: here(),
            ...Strike.parry({ blade: "rival", side: "right", line: { against: { performer: "a", action: "thrust" } }, hold: 0.5 }),
          }),
      ];
    },
    promises: [
      { type: "order", instants: [at("thrust"), { type: "event", subject: "b", event: "stroke", action: "parry" }, at("taken", "end")] },
      // The point never comes to the partner's breast.
      {
        type: "apart", a: POINT, b: { type: "region", subject: "b", region: "sternum" }, minimum: 0.1,
        during: { type: "between", from: at("thrust", "start"), to: at("taken", "end") },
      },
      held("sword", at("taken")),
    ],
  };
}

function solo(
  name: string, weapon: keyof typeof WEAPONS, play: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore,
  promises: readonly IMotionFeaturePromise[], side: AutoMovieHumanSide = "right", handle: string = "grip",
): IMotionFeatureCase {
  return {
    name, location: here(), performers: [armed.PERFORMER],
    get props() { return [armed.prop(weapon, WEAPONS[weapon](weapon), side)]; },
    get composition() { return play(armed.take(weapon, handle, side)); },
    promises,
  };
}

const WEAPONS = { sword: armed.sword, knife: armed.knife, club: armed.club } satisfies Record<string, (id: string) => IAutoMovieModelDeclaration>;

function one(id: string, play: IAutoMovieMotionHumanPlay): (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore {
  return (chain) => chain.play({ id, location: here(), ...play });
}

function strokes(action: string): IMotionFeaturePromise {
  return { type: "order", instants: [at(action, "strokeStart"), at(action), at(action, "strokeEnd")] };
}

function meets(a: IMotionFeaturePoint, point: IAutoMovieVector3, action: string): IMotionFeaturePromise {
  return { type: "meet", a, b: { type: "world", point }, during: { type: "at", instants: [at(action)] } };
}

/** The sword points this way, by the cosine between them. */
function points(instant: IMotionFeatureCase.Instant, along: IAutoMovieVector3, minimum: number): IMotionFeaturePromise {
  return { type: "past", point: POINT, of: GRIP, along, as: "share", minimum, during: { type: "at", instants: [instant] } };
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: AutoMovieGeometryQuaternion.identity() } };
}

function mirrored({ x, y, z }: IAutoMovieVector3, side: AutoMovieHumanSide): IAutoMovieVector3 {
  return { x: side === "left" ? -x : x, y, z };
}

function facing(distance: number): IMotionFeatureCase.IPerformer {
  return { subject: "b", body: "m-average", at: { x: 0, y: 0, z: distance }, yaw: 180 };
}

/** The partner's sword, at the right hand of a partner facing back. */
function rival(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "rival", location: here(), subject: armed.sword("rival"), fixed: false,
    frame: { position: { x: 0.25, y: 0.95, z: DUEL - 0.2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
  });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BEHIND: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
const TO_LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const TO_RIGHT: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
const WAYS = { forward: AHEAD, back: BEHIND, left: TO_LEFT, right: TO_RIGHT } as const;

const POINT: IMotionFeaturePoint = { type: "site", prop: "sword", site: "point" };
const EDGE: IMotionFeaturePoint = { type: "site", prop: "sword", site: "edge" };
const GRIP: IMotionFeaturePoint = { type: "site", prop: "sword", site: "grip" };
const CHEST: IMotionFeaturePoint = { type: "joint", subject: "a", bone: "chest" };
const FIST: IMotionFeaturePoint = { type: "socket", subject: "a", socket: "fistLeft" };
const SOLE: Readonly<Record<AutoMovieHumanSide, IMotionFeaturePoint>> = {
  left: { type: "socket", subject: "a", socket: "soleLeft" }, right: { type: "socket", subject: "a", socket: "soleRight" },
};

const PARRY: IAutoMovieMotionPerformance.IActionKey = { performer: "b", action: "parry" };

/** Marks at the height of the breast before the right shoulder, for the edge, a standing point, a step's and a lunge's. */
const MARK: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1 };
const FAR: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.25 };
const FARTHER: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.5 };
const LUNGE: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.8 };

/** A mark for a short weapon, within the reach of a bent arm. */
const NEAR: IAutoMovieVector3 = { x: -0.1, y: 1.2, z: 0.6 };

/** Raised before the right shoulder. */
const DISPLAY: IAutoMovieVector3 = { x: -0.2, y: 1.18, z: 0.32 };

/** Two fencers' distance, root to root, metres. */
const DUEL = 1.6;

const GUARDS: readonly IGuardRow[] = [
  { guard: "high", blade: [[UP, 0.85], [BEHIND, 0.25]], hilt: { minimum: 0.45, maximum: 0.65 } },
  { guard: "shoulder", blade: [[UP, 0.9], [BEHIND, 0.2]], hilt: { minimum: -0.1, maximum: 0.2 } },
  { guard: "middle", blade: [[AHEAD, 0.8], [UP, 0.35]], hilt: { minimum: -0.7, maximum: -0.45 } },
  { guard: "middle", side: "left", blade: [[AHEAD, 0.8], [UP, 0.35]], hilt: { minimum: -0.7, maximum: -0.45 } },
  { guard: "low", blade: [[AHEAD, 0.75], [DOWN, 0.45]], hilt: { minimum: -0.7, maximum: -0.45 } },
  { guard: "ox", blade: [[AHEAD, 0.95]], hilt: { minimum: 0.2, maximum: 0.45 } },
  { guard: "hanging", blade: [[DOWN, 0.75], [AHEAD, 0.3]], hilt: { minimum: 0.3, maximum: 0.5 } },
  { guard: "tail", blade: [[BEHIND, 0.75], [DOWN, 0.4]], hilt: { minimum: -0.8, maximum: -0.5 } },
];

/** Where each cut comes from: out to the blade hand's side and up. */
const CUTS: Readonly<Record<IAutoMovieMotionHumanSword.Line, readonly [out: number, up: number]>> = {
  above: [0, 1], aboveForehand: [1, 1], forehand: [1, 0], belowForehand: [1, -1],
  below: [0, -1], belowBackhand: [-1, -1], backhand: [-1, 0], aboveBackhand: [-1, 1],
};
const LINES: readonly IAutoMovieMotionHumanSword.Line[] = [
  "above", "aboveForehand", "forehand", "belowForehand", "below", "belowBackhand", "backhand", "aboveBackhand",
];

const PARRIES = [
  ["highOutside", "right"], ["highInside", "right"], ["lowOutside", "right"], ["lowInside", "right"], ["highOutside", "left"],
] as const;

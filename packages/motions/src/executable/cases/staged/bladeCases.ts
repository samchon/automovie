import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import { v } from "../../../internal/statement/v";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bladeAct } from "./bladeAct";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { fightAct } from "./fightAct";
import { footRaised } from "./footRaised";
import { goesHome } from "./goesHome";
import { limbs } from "./limbs";
import { lungeWay } from "./lungeWay";
import { metBy } from "./metBy";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

/**
 * A sword, a knife and a club that one hand holds: guards, cuts from every side, thrusts with and
 * without a step, parries and a riposte.
 *
 * Every number is stated for the right hand and mirrored for the left one. Those of the body grow with whoever acts.
 */
export function bladeCases(): readonly IStagedCase[] {
  return [
    ...(Object.keys(GUARDS) as readonly (keyof typeof GUARDS)[]).map((kind) => guard(`blade-guard-${kind}-right`, GUARDS[kind], "right")), guard("blade-guard-middle-left", GUARDS.middle, "left"),
    lowThenHigh(), onDisplay(), enGarde(),
    ...(Object.keys(LINES) as readonly (keyof typeof LINES)[]).map((kind) => cut(`blade-cut-${kind}-right`, kind, {})), ...(["forehand", "aboveBackhand"] as const).map((kind) => cut(`blade-cut-${kind}-left`, kind, { side: "left" })),
    // With nobody there, the edge goes by at the end of the arm.
    cut("blade-cut-at-nobody-sword", "aboveForehand", { mark: v(-0.15, 1.2, 0.95) }), cut("blade-cut-at-nobody-knife", "aboveForehand", { kind: "knife", mark: v(-0.15, 1.2, 0.66) }), bareHand(),
    // The author's own turning point and times.
    cut("blade-cut-authored", "above", { times: [0.35, 0.35], speed: 5 }), cut("blade-strike-cut", "above", {}), partner(),
    thrust("blade-thrust-right", { on: FAR }), thrust("blade-thrust-left", { on: FAR, side: "left" }), thrust("blade-thrust-at-nobody", { on: v(-0.15, 1.3, 1.36) }),
    // A feint goes half of the way and is taken back, and a stroke that a parry is to meet stops a forearm short.
    thrust("blade-thrust-feint", { on: v(FAR.x, FAR.y, 1.02), spares: 0.1 }), thrust("blade-thrust-parried", { on: v(FAR.x, FAR.y, FAR.z - 0.26), spares: 0.22 }),
    thrust("blade-thrust-with-a-step", { on: v(-0.15, 1.2, 1.5), step: { metres: 0.3, returns: false } }), thrust("blade-thrust-with-a-lunge", { on: v(-0.15, 1.2, 1.5), step: { metres: 0.35, returns: true } }),
    thrust("blade-lunge", { on: v(-0.15, 1.2, 1.76), step: { metres: 0.65, returns: true } }), thrust("blade-lunge-authored", { on: v(-0.15, 1.2, 1.73), step: { metres: 0.6, returns: true } }),
    ...(Object.keys(PARRIES) as readonly (keyof typeof PARRIES)[]).map((kind) => guard(`blade-parry-${kind}-right`, PARRIES[kind], "right", true)), guard("blade-parry-highOutside-left", PARRIES.highOutside, "left", true),
    riposte(), duel(),
    cut("blade-clubSwing", "forehand", { kind: "club", mark: NEAR }), cut("blade-clubStrike", "above", { kind: "club", mark: NEAR }), cut("blade-knifeSlash", "forehand", { kind: "knife", mark: NEAR }), cut("blade-knifeBackslash", "backhand", { kind: "knife", mark: NEAR }),
    thrust("blade-knifeStab", { kind: "knife", on: v(-0.1, 1.2, 0.68) }), stabOverhand(),
  ];
}

/** Marks at the height of the breast before the right shoulder, for an edge, for a point, and for something short. */
const MARK: IAutoMovieVector3 = v(-0.15, 1.2, 0.9);
const FAR: IAutoMovieVector3 = v(-0.15, 1.2, 1.25);
const NEAR: IAutoMovieVector3 = v(-0.1, 1.2, 0.62);

const ROOT_HALF = Math.SQRT1_2;

/** Where each cut comes from: out to the side of the hand that holds the blade, and up. */
const LINES = {
  above: [0, 1], aboveForehand: [ROOT_HALF, ROOT_HALF], forehand: [1, 0], belowForehand: [ROOT_HALF, -ROOT_HALF],
  below: [0, -1], belowBackhand: [-ROOT_HALF, -ROOT_HALF], backhand: [-1, 0], aboveBackhand: [-ROOT_HALF, ROOT_HALF],
} as const satisfies Record<string, readonly [out: number, up: number]>;

type IGuard = Pick<bladeAct.IGuard, "grip" | "blade" | "edge">;

const GUARDS = {
  high: { grip: v(-0.15, 1.73, 0.1), blade: v(0, 0.9, -0.43), edge: v(0, 0.4, 1) },
  shoulder: { grip: v(-0.25, 1.42, 0.2), blade: v(0, 0.95, -0.3), edge: v(0, 0.3, 1) },
  middle: { grip: v(-0.08, 1.1, 0.42), blade: v(0, 0.43, 0.9), edge: v(0, -1, 0.4) },
  low: { grip: v(-0.1, 1.1, 0.4), blade: v(0, -0.5, 0.86), edge: v(0, -1, 0) },
  ox: { grip: v(-0.22, 1.62, 0.15), blade: v(0, -0.05, 1), edge: v(0, 1, 0) },
  hanging: { grip: v(-0.2, 1.66, 0.3), blade: v(0, -0.86, 0.5), edge: v(0, 0.5, 1) },
  tail: { grip: v(-0.3, 1.05, -0.08), blade: v(0, -0.45, -0.89), edge: v(0, -1, 0) },
} as const satisfies Record<string, IGuard>;

/** The blade stands up or hangs down in the line it closes. */
const PARRIES = {
  highOutside: { grip: v(-0.32, 1.12, 0.38), blade: v(0, 0.95, 0.3), edge: v(-1, 0, 0) }, highInside: { grip: v(0.1, 1.12, 0.4), blade: v(0, 0.95, 0.3), edge: v(1, 0, 0) },
  lowOutside: { grip: v(-0.32, 1.3, 0.38), blade: v(0, -0.92, 0.38), edge: v(-1, 0, 0) }, lowInside: { grip: v(0.1, 1.3, 0.4), blade: v(0, -0.92, 0.38), edge: v(1, 0, 0) },
} as const satisfies Record<string, IGuard>;

const [GRIP, POINT] = [onPart("sword", "grip"), onPart("sword", "tip")];

/** For the hand of one side. All is stated for the right one. */
function mirrored<T extends IGuard>({ grip, blade, edge }: T, side: AutoMovieBodySide): IGuard {
  const of = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => v(-x * outOf(side), y, z);
  return { grip: of(grip), blade: of(blade), edge: of(edge) };
}

function guard(name: string, stated: IGuard, side: AutoMovieBodySide, quick: boolean = false): IStagedCase {
  const stands = mirrored(stated, side);
  return companyCase(name, {
    seconds: 2, things: () => [bladeAct.thing("sword")],
    does: () => [
      ...bladeAct.held({ thing: "sword", side }), ...bladeAct.guards({ ...stands, arrives: quick ? 0.35 : 0.7, lasts: 0.5 }), propAct.home(at("guard/end"), side),
      // The blade points where the name says, and the point stays there.
      bodySeen.past(POINT, GRIP, AutoMovieGeometryVector3.normalize(stands.blade), ["guard/arrival", "guard/end"], { least: 0.7 }), bodySeen.moved(POINT, "guard/arrival", "guard/end", { most: 0.05 }),
    ],
  });
}

function lowThenHigh(): IStagedCase {
  return companyCase("blade-guard-low-then-high", {
    seconds: 3.2, things: () => [bladeAct.thing("sword")],
    does: () => [
      ...bladeAct.held({ thing: "sword" }), ...bladeAct.guards({ ...GUARDS.low, id: "low", lasts: 0.5 }), ...bladeAct.guards({ ...GUARDS.high, id: "high", from: at("low/end"), lasts: 0.5 }), propAct.home(at("high/end")),
      bodySeen.moved(POINT, "low/arrival", "high/arrival", { least: limbs.metre(0.4) }, AXES.up),
    ],
  });
}

/** The shoulder of the blade is held at a place of the film. */
function onDisplay(): IStagedCase {
  const place = worldAt(v(-0.2, 1.18, 0.32));
  return companyCase("blade-guard-authored", {
    seconds: 2, things: () => [bladeAct.thing("sword")],
    does: () => [
      ...bladeAct.held({ thing: "sword" }),
      AutoMovieMotionStriking.guard({ id: "guard", location: here(), from: BEGIN, goes: null, arrives: 0.45, lasts: 0.55, sways: [], looks: [], stance: UNSTATED, raises: [{ end: onPart("sword"), target: place, hold: propAct.ANYHOW, arrives: "guard", stance: UNSTATED }] }),
      propAct.home(at("guard/end")), bodySeen.apart(onPart("sword"), place, ["guard/arrival", "guard/end"], { most: 0.03 }),
    ],
  });
}

/** The right foot goes ahead, and the point is on the opponent. */
function enGarde(): IStagedCase {
  const metres = 0.4;
  return companyCase("blade-en-garde", {
    seconds: 2.2, persons: [{ id: "a", moves: true }], things: () => [bladeAct.thing("sword")],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a", "sword"], from: "begin", to: "loads" }, { bodies: ["a", "sword"], from: "guard", to: null }],
        beats: [
          beat("still", 0.3), beat("loads", 0.35, { root: setCase.hipsAt(limbs.metres({ x: 0.06, y: -0.02 })), sets: "still" }), beat("passes", 0.18, { named: [footRaised("right", limbs.metres({ y: 0.05, z: metres / 2 }))] }), beat("guard", 0.22, { root: setCase.hipsAt(limbs.metres({ y: -0.1, z: metres / 2 })) }),
        ],
        contacts: [stanceWay.placed("right", {}, { from: "begin", to: "loads", sets: null }), stanceWay.placed("right", { z: limbs.inLegs(metres) }, { from: "guard", to: null, sets: null }, limbs.legOf("a")), stanceWay.placed("left", {}, { from: "begin", to: null, sets: null })],
      }),
      ...bladeAct.held({ thing: "sword" }), ...bladeAct.guards({ grip: v(-0.18, 1.1, 0.68), blade: v(0, 0.35, 0.94), edge: v(0, -1, 0.35), arrives: at("goes/guard") }),
      bodySeen.past(POINT, GRIP, AXES.ahead, "goes/guard", { least: 0.6 }), bodySeen.past(POINT, GRIP, AXES.up, "goes/guard", { least: 0.17 }), bodySeen.past("rightSole", "leftSole", AXES.ahead, "goes/guard", { least: limbs.metre(metres - 0.05), most: limbs.metre(metres + 0.05) }),
    ],
  });
}

interface ICut {
  readonly kind?: bladeAct.IKind;
  readonly side?: AutoMovieBodySide;

  /** Where it meets, for the right hand. */
  readonly mark?: IAutoMovieVector3;
  readonly times?: readonly [preparation: number, delivery: number];
  readonly speed?: number;
}

/** The edge comes from the side after which the line is named, and meets the mark. */
function cut(name: string, from: keyof typeof LINES, { kind = "sword", side = "right", mark = MARK, times: [preparation, delivery] = [0.45, 0.2], speed = 6 }: ICut): IStagedCase {
  const [out, up] = LINES[from];
  const source = { x: out * outOf(side), y: up };
  const place: IAutoMovieVector3 = { ...mark, x: -mark.x * outOf(side) };
  return companyCase(name, {
    seconds: 2.4, things: () => [bladeAct.thing(kind)],
    does: () => [
      ...bladeAct.held({ thing: kind, side }),
      ...bladeAct.strikes({ ...bladeAct.line(kind, source, place, side), kind, side, site: bladeAct.CUTS[kind], on: worldAt(place), from: BEGIN, speed, preparation, delivery }),
      bodySeen.moved(onPart(kind, bladeAct.CUTS[kind]), "blow/turn", "blow/contact", { least: limbs.metre(0.15) }, v(-source.x, -source.y, 0)),
    ],
  });
}

/** The bottom of the left fist comes down. */
function bareHand(): IStagedCase {
  return companyCase("blade-cut-of-the-bare-hand", {
    seconds: 2.4,
    does: () => [
      ...fightAct.guards({ sides: [], arrives: 0.3 }), ...fightAct.blows({ from: BEGIN, end: fightAct.bottomOf("left"), on: worldAt(v(0.15, 1.15, 0.52)), struck: { bodies: ["ground"] }, back: v(0.05, 0.6, -0.25), along: v(0, -1, 0.25), speed: 5, chest: [20, -10], preparation: 0.45, delivery: 0.2, returns: [goesHome({ side: "left" })] }),
      bodySeen.moved(fightAct.bottomOf("left"), "blow/turn", "blow/contact", { most: limbs.metre(-0.3) }, AXES.up),
    ],
  });
}

/** The shoulder of a partner stops the edge. */
function partner(): IStagedCase {
  const [distance, on] = [0.95, onPart("b", "leftShoulderTop")];
  return companyCase("blade-cut-at-a-partner", {
    seconds: 2.4, persons: [{ id: "a" }, { id: "b", at: v(0, 0, distance), facing: 180 }], things: () => [bladeAct.thing("sword")],
    does: () => [
      ...bladeAct.held({ thing: "sword" }),
      ...bladeAct.strikes({ ...bladeAct.line("sword", { x: -ROOT_HALF, y: ROOT_HALF }, v(-0.2, 1.45, distance)), kind: "sword", site: "edge", on, struck: "b", from: BEGIN, speed: 5 }),
    ],
  });
}

interface IThrust {
  readonly kind?: "sword" | "knife";
  readonly side?: AutoMovieBodySide;

  /** Where the point comes to, for the right hand. */
  readonly on: IAutoMovieVector3;

  /** Metres that it stays away from the place that is far. */
  readonly spares?: number;

  /** A step of the right foot with it, and whether that foot comes back. */
  readonly step?: { readonly metres: number; readonly returns: boolean };
}

/** The point comes straight ahead. */
function thrust(name: string, { kind = "sword", side = "right", on, spares, step }: IThrust): IStagedCase {
  const place: IAutoMovieVector3 = { ...on, x: -on.x * outOf(side) };
  const point = onPart(kind, "tip");
  const ends: number = step === undefined || step.returns ? 0 : step.metres;
  return companyCase(name, {
    seconds: step === undefined ? 2.4 : 3.6, persons: [{ id: "a", moves: step !== undefined }], things: () => [bladeAct.thing(kind)],
    does: () => [
      ...(step === undefined ? [] : [lungeWay({ side: "right", metres: step.metres, returns: step.returns, sinks: 0.04 + 0.25 * step.metres })]), ...bladeAct.held({ thing: kind, side }),
      ...bladeAct.strikes({
        kind, side, site: "tip", on: worldAt(place), from: BEGIN, back: v(0, -0.02, step === undefined ? -0.35 : -0.35 - 0.5 * step.metres), along: AXES.ahead, speed: spares === undefined ? 3 : null, stands: bladeAct.AHEADS, chest: side === "left" ? [25, -20] : [-25, 20],
        ...(step === undefined ? {} : { preparation: at("goes/loads"), delivery: at("goes/plants") }), returns: ends,
      }),
      bodySeen.past(point, onPart(kind, "grip"), AXES.ahead, "blow/contact", { least: 0.9 * (bladeAct.REACH[kind].ends - 0.04) }),
      ...(spares === undefined ? [] : [bodySeen.apart(point, worldAt({ ...FAR, x: -FAR.x * outOf(side) }), ["blow/begin", "blow/end"], { least: spares })]),
      ...(step === undefined ? [] : [
        bodySeen.moved("rightSole", "blow/begin", "goes/plants", { least: limbs.metre(step.metres - 0.05) }, AXES.ahead), bodySeen.moved("leftToePads", "blow/begin", "goes/plants", { most: limbs.leg(0.021) }),
        bodySeen.moved("rightSole", "blow/begin", "goes/stands", step.returns ? { most: 0.03 } : { least: limbs.metre(step.metres - 0.05) }), ...(step.returns ? [] : [bodySeen.moved("leftSole", "goes/plants", "goes/stands", { least: limbs.leg(0.162) }, AXES.ahead)]),
      ]),
    ],
  });
}

/** The parry stands on, and the point leaves from it. */
function riposte(): IStagedCase {
  return companyCase("blade-bind-then-riposte", {
    seconds: 3.2, things: () => [bladeAct.thing("sword")],
    does: () => [
      ...bladeAct.held({ thing: "sword" }), ...bladeAct.guards({ ...PARRIES.highInside, id: "bind", arrives: 0.4, lasts: 0.6 }), bodySeen.moved(POINT, "bind/arrival", "bind/end", { most: 0.05 }),
      ...bladeAct.strikes({ kind: "sword", site: "tip", on: worldAt(FAR), from: at("bind/end"), back: v(0.05, 0, -0.3), along: AXES.ahead, speed: 3, stands: bladeAct.AHEADS, preparation: 0.3 }),
    ],
  });
}

/** A thrust that the blade of the partner beats aside. The point never comes to the breast. */
function duel(): IStagedCase {
  const breast: IAutoMovieFrameReference = onPart("b", "sternum");
  return companyCase("blade-thrust-parried-and-taken", {
    seconds: 3, persons: [{ id: "a" }, { id: "b", at: v(0, 0, 1.4), facing: 180 }], things: () => [bladeAct.thing("sword"), bladeAct.thing("sword", "rival")],
    does: () => [
      ...bladeAct.held({ thing: "sword" }), ...bladeAct.held({ thing: "rival", person: "b" }), metBy(["sword"], ["rival"], { type: "solid" }),
      ...bladeAct.strikes({ kind: "sword", site: "tip", on: { type: "base", frame: onPart("b", "sternum") }, struck: "b", from: BEGIN, back: v(-0.1, -0.05, -0.4), along: v(0.1, 0, 1), speed: null, stands: bladeAct.AHEADS, preparation: 0.45, delivery: 0.25, finish: 0.5, comes: null }),
      // The blade of the partner stands in the line, and goes on to the outside with the other one.
      AutoMovieMotionStriking.defend({
        id: "parry", location: here(), from: BEGIN, reads: 0.25, goes: null, arrives: 0.35, contact: at("blow/contact"), lasts: 0.5, stance: UNSTATED, returns: [goesHome({ person: "b" })],
        answers: [{ end: onPart("rival", "grip"), target: bodyWish.spot("b", v(-0.06, 1.12, 0.42), bladeAct.turned({ blade: v(-0.1, 0.92, 0.35), edge: v(-1, 0, 0) })), hold: propAct.nearly(10), stance: UNSTATED }],
      }),
      bodySeen.apart(POINT, breast, ["blow/begin", "parry/leaves"], { least: 0.1 }),
    ],
  });
}

/** The point comes down out of the bottom of the fist. */
function stabOverhand(): IStagedCase {
  const [blade, edge]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [v(0, -0.86, 0.5), v(0, 0.5, 0.86)];
  return companyCase("blade-stabOverhand", {
    seconds: 2.4, things: () => [bladeAct.thing("knife")],
    does: () => [
      ...bladeAct.held({ thing: "knife", handle: "reverseGrip" }),
      ...bladeAct.strikes({
        kind: "knife", reverse: true, site: "tip", on: worldAt(v(-0.12, 1.15, 0.58)), from: BEGIN, back: v(-0.08, 0.38, -0.12), along: v(0, -0.93, 0.35), speed: 4,
        stands: [{ blade: v(0, -0.5, 0.86), edge: v(0, 0.86, 0.5) }, { blade, edge }, { blade, edge }], chest: [-20, 15],
      }),
      bodySeen.moved(onPart("knife", "tip"), "blow/turn", "blow/contact", { most: limbs.metre(-0.1) }, AXES.up), bodySeen.past(onPart("knife", "grip"), onPart("knife", "tip"), AXES.up, "blow/contact", { least: 0.1 }),
    ],
  });
}

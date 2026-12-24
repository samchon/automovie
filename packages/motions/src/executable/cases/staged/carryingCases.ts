import { AutoMovieArchetypeBox, AutoMovieArchetypeDrinkware, AutoMovieArchetypeKettlebell, AutoMovieArchetypeServingTray } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionCarrying } from "../../../templates/interaction/carrying/AutoMovieMotionCarrying";
import { AutoMovieMotionPropActs } from "../../../templates/interaction/handling/AutoMovieMotionPropActs";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { barGrip } from "./barGrip";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { gaitOf } from "./gaitOf";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { standsUntil } from "./standsUntil";
import { tableAt } from "./tableAt";
import { upright } from "./upright";

/**
 * Loads that two hands lift, set down, push over a table, turn with and carry over some steps, two
 * kettlebells that hang, loads that are pushed, pulled and dragged, and things that a hand lets go.
 *
 * All places, masses and seconds are chosen.
 *
 * A heavy load is held at the same place as a light one. How far the trunk leans for it follows from the balance.
 */
export function carryingCases(): readonly IStagedCase[] {
  return [
    carried("carry-box", CARTON), carried("carry-tray", TRAY), carried("carry-generic-box", PLAIN), carried("carry-walk-with-load", CARTON), carried("carry-walk-with-load-heavy", HEAVY),
    raised(), lowered("right"), lowered("left"), slid(), turned(), hangs(false), hangs(true),
    pushed("push", { way: 1 }), pushed("pull", { way: -1 }), pushed("drag", { way: 1, behind: true }), pushed("heavy", { way: 1, mass: 60 }), pressed(),
    droppedBall(), droppedCup(),
  ];
}

/** A load on the table before the person, and how each hand holds it. */
interface ILoad {
  readonly thing: () => { readonly model?: IPlacedModel; readonly box?: IAutoMovieStagingBody };
  readonly grip: (side: AutoMovieHumanSide) => IAutoMovieMotionJoin;

  /** Metres from the origin of the load down to what it stands on. */
  readonly sinks?: number;
}

const HELD: IAutoMovieVector3 = { x: 0, y: 1, z: 0.45 };
const TOP: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.45 };

function bars(mass: number): ILoad {
  return {
    thing: () => ({ model: placeModel({ declaration: AutoMovieArchetypeBox.create({ location: here(), id: "load", width: 0.34, height: 0.28, depth: 0.28, mass, sideHandles: true }, 1), at: TOP }) }),
    grip: (side) => barGrip.join(side, { on: onPart("load", `${side}Grip`), radius: 0.018, turn: side === "right" ? 0 : 180 }),
  };
}
const CARTON: ILoad = bars(2.5);
const HEAVY: ILoad = bars(17.5);

/** The palms lie flat on both sides of a box without handles. */
const PLAIN: ILoad = {
  thing: () => ({ box: placeBox({ id: "load", half: { x: 0.15, y: 0.11, z: 0.13 }, mass: 2, at: { ...TOP, y: TOP.y + 0.11 } }) }), sinks: 0.11,
  grip: (side) => gripOf({ side, on: onPart("load"), at: { x: side === "left" ? 0.15 : -0.15, y: 0, z: 0 }, out: AXES[side], fingers: AXES.ahead, before: {} }),
};

/** The fingers go under both ends of a tray and the thumbs lie on its rim. */
const TRAY: ILoad = {
  thing: () => ({ model: placeModel({ declaration: AutoMovieArchetypeServingTray.create({ location: here(), id: "load", mass: 0.7, wall: 0.012 }, 1), at: TOP }) }),
  grip: (side) => gripOf({ side, on: onPart("load", `${side}Grip`), at: { x: 0, y: 0, z: 0 }, out: AXES.up, fingers: { x: 1, y: 0, z: 0 }, before: { y: 0.006, z: 0.04 } }),
};

/** Both hands take the load off the table: the act `lifts`. */
function lifts({ grip, sinks = 0 }: ILoad, { lead = "right", to = HELD, holds = null }: { readonly lead?: AutoMovieHumanSide; readonly to?: IAutoMovieVector3; readonly holds?: IAutoMovieInstantReference | null } = {}): IAutoMovieStagingGroup {
  const [first, other] = [lead, otherOf(lead)];
  return AutoMovieMotionCarrying.lift({
    id: "lifts", location: here(), from: at(STAGE_START.id, 0.3), support: { a: tableAt.spot(), b: facing(shifted(onPart("load"), { y: -sinks })), clear: 0.05 },
    grip: grip(first), closes: graspOf({ side: first, on: "load" }), others: [{ grip: grip(other), closes: graspOf({ side: other, on: "load" }) }],
    arrives: 0.5, loads: 0.2, holds, carry: comesTo(onPart("load"), worldAt({ ...to, y: to.y + sinks }), 0.6), stays: 0, stance: UNSTATED,
  });
}

function loaded(name: string, load: ILoad, shown: Pick<companyCase.ICompany, "seconds" | "persons" | "does" | "boxes">): IStagedCase {
  return {
    name,
    // The load is made with the stage, because a rig costs a compilation.
    stage: (person) => {
      const { model, box } = load.thing();
      return companyCase(name, { ...shown, boxes: [tableAt(TOP, { x: 0.35, z: 0.17 }), ...(shown.boxes ?? []), ...(box === undefined ? [] : [box])], things: () => (model === undefined ? [] : [model]) }).stage(person);
    },
  };
}

/** The load is lifted and carried back over six steps, kept level before the trunk. */
function carried(name: string, load: ILoad): IStagedCase {
  const gait = { step: 0.3, seconds: 0.45, steps: 6, way: -1 } as const;
  return loaded(name, load, {
    seconds: 1.7 + gaitOf.lasts(gait) + 0.4, persons: [{ id: "a", moves: true }],
    does: () => [
      standsUntil("a", at("walks/begin")), lifts(load),
      AutoMovieMotionCarrying.carry({
        id: "walks", location: here(), from: at("lifts/end"), grips: [], steps: gaitOf(gait), arrival: null,
        keeps: comesTo(onPart("load"), shifted(onPart("a"), { y: 0.05 + (load.sinks ?? 0), z: 0.42 }), 0.4),
      }),
      promised("the load has gone along", here(), at("walks/end"), { type: "distance", from: held(onPart("load"), at("walks/begin")), to: onPart("load"), along: AXES.back }, { least: 1.3 }),
    ],
  });
}

function raised(): IStagedCase {
  return loaded("carry-lift-two-hand", CARTON, { seconds: 2, does: () => [lifts(CARTON, { to: { ...HELD, y: 1.2 } })] });
}

/** The load is lifted and put back a little to the left. The hand that leads takes hold first and leaves first. */
function lowered(lead: AutoMovieHumanSide): IStagedCase {
  return loaded(`carry-set-down-two-hand${lead === "right" ? "" : "-left-lead"}`, CARTON, {
    seconds: 3.6,
    does: () => [
      lifts(CARTON, { lead, holds: at("sets/leaves") }),
      AutoMovieMotionCarrying.setDown({
        id: "sets", location: here(), from: at("lifts/end"), grip: null, place: { a: tableAt.spot({ x: 0.05 }), b: facing(onPart("load")), clear: 0.04 }, arrives: 0.7, releases: 0.2, opens: null,
        returns: goesHome({ side: lead }), stays: null, others: [{ grip: null, opens: null, returns: goesHome({ side: otherOf(lead), arrives: 0.6 }) }], stance: UNSTATED,
      }),
    ],
  });
}

/** Both palms push a box over the table to the left. */
function slid(): IStagedCase {
  const [right, left] = [PLAIN.grip("right"), PLAIN.grip("left")];
  const flat: IAutoMovieDirections = { x: { type: "open" }, z: { type: "open" } };
  return loaded("carry-slide-on-surface", PLAIN, {
    seconds: 2.2,
    does: () => [
      { type: "relation", id: "stands", location: here(), during: { type: "interval", from: STAGE_START, to: at("slides/begin") }, meet: "frames", a: tableAt.spot(), b: shifted(onPart("load"), { y: -0.11 }) },
      ...([["right", right], ["left", left]] as const).map(([side, { a, b, hold }]): IAutoMovieStagingGroup => AutoMovieMotionPropActs.pushPull({
        id: `${side} pushes`, location: here(), from: at(STAGE_START.id, 0.3), handles: [{ a: b, b: facing(a), ...(hold === undefined ? {} : { hold }) }], arrives: 0.5, work: { type: "presses", lasts: 1 },
        returns: [], recovers: 0, stance: UNSTATED,
      })),
      AutoMovieMotionCarrying.slideOnSurface({
        id: "slides", location: here(), from: at("right pushes/contact"), grips: [], surface: { a: onPart("table", "top"), b: facing(shifted(onPart("load"), { y: -0.11 })), hold: flat },
        way: { points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0.15, y: 0, z: 0 } }], attitude: { type: "keyed", keys: [{ at: at("begin"), rotation: { x: 0, y: 0, z: 0, w: 1 } }] }, pace: { type: "eased" } },
        lasts: 1, stance: UNSTATED,
      }),
    ],
  });
}

/** The person turns a quarter to the left on the balls of both feet with the load before the trunk. */
function turned(): IStagedCase {
  return loaded("carry-turn-in-place", CARTON, {
    seconds: 4.2, persons: [{ id: "a", moves: true }],
    does: () => [
      standsUntil("a", at("turns/begin")), lifts(CARTON, { to: { ...HELD, z: 0.4 } }),
      AutoMovieMotionCarrying.turn({
        id: "turns", location: here(), from: at("lifts/end"), grips: [], arrives: 2, balanced: ["a", "load"],
        faces: { frame: onPart("a"), in: held(onPart("a"), STAGE_START), facing: 90, spread: { distance: 0.05, angle: 5 } },
        pivots: SIDES.map((side) => ({ a: facing(held(onPart("a", `${side}ToePads`), STAGE_START)), b: onPart("a", `${side}ToePads`), hold: {} })),
      }),
      promised("the load has come to the left", here(), at("turns/end"), { type: "distance", from: onPart("a"), to: onPart("load"), along: AXES.left }, { least: limbs.metre(0.3) }),
    ],
  });
}

/** Two kettlebells are taken off low stands beside the body and hang from the hands, standing or over some steps. */
function hangs(walks: boolean): IStagedCase {
  const gait = { step: 0.3, seconds: 0.5, steps: 4 } as const;
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const place = (side: AutoMovieHumanSide): IAutoMovieVector3 => ({ x: side === "left" ? 0.34 : -0.34, y: 0.42, z: 0.05 });
  const load = (side: AutoMovieHumanSide): AutoMovieMotionCarrying.ICarryHang.ILoad => ({
    grip: null, limb: null, place: { end: onPart(`${side} bell`), target: shifted(onPart("a"), { x: side === "left" ? 0.36 : -0.36 }), hold: SIDEWAYS, arrives: 0.4, stance: UNSTATED },
  });
  return companyCase(walks ? "carry-walk-with-load-hung" : "carry-hang-kettlebells", {
    seconds: walks ? 1.6 + gaitOf.lasts(gait) + 0.4 : 2.6, persons: [{ id: "a", moves: true }], boxes: sides.map((side) => tableAt(place(side), { id: `${side} stand`, x: 0.12, z: 0.12 })),
    // The bar of the handle runs along the +X of the bell, which points back here.
    things: () => sides.map((side) => placeModel({ declaration: AutoMovieArchetypeKettlebell.create({ location: here(), id: `${side} bell`, diameter: 0.21, window: 0.12 }, 1), at: place(side), facing: 90 })),
    does: () => [
      standsUntil("a", at("hangs/begin")),
      ...sides.map((side) => AutoMovieMotionCarrying.lift({
        id: `takes ${side}`, location: here(), from: at(STAGE_START.id, 0.3), support: { a: tableAt.spot({}, 90, `${side} stand`), b: facing(onPart(`${side} bell`)), clear: 0.04 }, others: [],
        grip: barGrip.join(side, { on: onPart(`${side} bell`, "grip"), radius: 0.0175, turn: side === "right" ? 180 : 0 }), closes: graspOf({ side, on: `${side} bell` }),
        arrives: 0.6, loads: 0.3, holds: null, stays: 0, stance: UNSTATED, carry: { end: onPart(`${side} bell`), target: worldAt({ ...place(side), y: 0.5 }), arrives: 0.4, stance: UNSTATED },
      })),
      AutoMovieMotionCarrying.carryHang({
        id: "hangs", location: here(), from: at("takes right/end"), loads: [load("left"), load("right")],
        moves: walks ? { type: "walks", steps: gaitOf(gait) } : {
          type: "stands",
          bears: {
            lasts: at("close"), balanced: ["a", "left bell", "right bell"], pose: UNSTATED,
            ends: [foot("leftHeel"), foot("leftToePads"), foot("rightHeel"), foot("rightToePads")],
          },
        },
      }),
    ],
  });
}

/** A part of a foot where it stood at the begin. */
function foot(part: string): IAutoMovieMotionJoin {
  return { a: facing(held(onPart("a", part), STAGE_START)), b: onPart("a", part), hold: {} };
}

/** A tall crate that is moved over the ground by its two bars. */
function pushed(name: string, { way, behind = false, mass = 29.5 }: { readonly way: 1 | -1; readonly behind?: boolean; readonly mass?: number }): IStagedCase {
  const gait = { step: 0.4, seconds: 0.65, steps: 4, way } as const;
  const far: number = way * (gait.steps - 0.5) * gait.step;
  const place: IAutoMovieVector3 = { x: 0, y: 0, z: behind ? -0.32 : 0.42 };
  return companyCase(`push-pull-${name}`, {
    seconds: 0.9 + gaitOf.lasts(gait) + 0.8, persons: [{ id: "a", moves: true }], things: () => [crate(place, mass)],
    does: () => [
      standsUntil("a", at("moves/contact")), stays("moves/contact"),
      AutoMovieMotionPropActs.pushPull({
        id: "moves", location: here(), from: at(STAGE_START.id, 0.3), handles: [handle("right"), handle("left")], arrives: 0.6, stance: UNSTATED, returns: [], recovers: 0.5,
        work: {
          type: "travels", steps: gaitOf(gait),
          load: { course: { type: "points", frame: onPart("sled"), in: worldAt(place), attitude: { type: "keyed", keys: [{ at: at("begin"), rotation: { x: 0, y: 0, z: 0, w: 1 } }] }, points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: far } }] }, pace: { type: "eased" } },
        },
      }),
    ],
  });
}

/** The person leans on a crate that does not move, and stands up again. */
function pressed(): IStagedCase {
  return companyCase("push-pull-press", {
    seconds: 3.2, things: () => [crate({ x: 0, y: 0, z: 0.42 }, 200)],
    does: () => [
      stays(null),
      AutoMovieMotionPropActs.pushPull({
        id: "presses", location: here(), from: at(STAGE_START.id, 0.3), handles: [handle("right"), handle("left")], arrives: 0.6, work: { type: "presses", lasts: 1.5 },
        stance: { ...UNSTATED, named: [{ frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: limbs.legs({ z: 0.108 }), spread: { distance: 0.03, angle: 15 } }] },
        returns: [goesHome(), goesHome({ side: "left" })], recovers: 0.5,
      }),
    ],
  });
}

function crate(place: IAutoMovieVector3, mass: number): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeBox.create({ location: here(), id: "sled", width: 0.36, height: 1.7, depth: 0.28, mass, sideHandles: true }, 1), at: place });
}

/** The crate stands where it stood until a moment. */
function stays(until: string | null): ReturnType<IStagedCase["stage"]>["statements"][number] {
  return {
    type: "relation", id: "crate stands", location: here(), during: { type: "interval", from: STAGE_START, to: until === null ? null : at(until) }, meet: "frames",
    a: held(onPart("sled"), STAGE_START), b: onPart("sled"),
  };
}

/** A palm round a bar of the crate, face to face as this act asks for it. */
function handle(side: AutoMovieHumanSide): IAutoMovieMotionJoin {
  const { a, b, ...join } = barGrip.join(side, { on: onPart("sled", `${side}Grip`), radius: 0.018, turn: side === "right" ? 0 : 180 });
  return { ...join, a, b: facing(b) };
}

/** A ball under the palm. */
function droppedBall(): IStagedCase {
  const radius: number = ballAct.RADIUS.baseball;
  const { a, b } = gripOf({ on: shifted(onPart("ball"), { y: radius }), out: AXES.up, fingers: AXES.ahead, before: { y: radius, z: 0.03 } });
  return dropped("release-held-ball", "ball", { a: b, b: a }, { things: () => [ballAct.ball("baseball")] });
}

/** A cup in the fist. */
function droppedCup(): IStagedCase {
  return dropped("release-dropped-cup", "cup", barGrip.join("right", { on: upright(shifted(onPart("cup"), { y: 0.03 })), radius: 0.035, hold: "firm" }), {
    things: () => [inHand.placed(placeModel({ declaration: AutoMovieArchetypeDrinkware.create({ location: here(), id: "cup", kind: "cup" }), at: HELD }))],
  });
}

/** The hand opens, and what it held falls to the ground. */
function dropped(name: string, thing: string, grip: IAutoMovieMotionJoin, there: Pick<companyCase.ICompany, "boxes" | "things">): IStagedCase {
  return companyCase(name, {
    ...there, seconds: 1.4,
    does: () => [
      inHand.holds(thing, grip, at("lets/begin")),
      AutoMovieMotionPropActs.release({
        id: "lets", location: here(), from: at(STAGE_START.id, 0.4), grip: { ...grip, lead: 0 }, lets: 0.1,
        opens: { bends: digitBends("a", "right", "flat"), arrives: 0.12 }, after: 0.3, stance: UNSTATED,
      }),
      promised("it has fallen", here(), at("lets/end"), { type: "distance", from: onPart(thing), to: held(onPart(thing), at("lets/begin")), along: AXES.up }, { least: 0.2 }),
    ],
  });
}

/** The bar of a kettlebell runs back and forth. */
const SIDEWAYS: IAutoMovieDirections = { turnX: { type: "bounded", least: -20, most: 20 }, turnY: { type: "open" }, turnZ: { type: "bounded", least: -20, most: 20 } };

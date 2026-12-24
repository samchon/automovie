import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeDog, AutoMovieArchetypePlyoBox, AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { handHangs } from "./handHangs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { runWay } from "./runWay";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { still } from "../../../internal/expression/still";
import { tableAt } from "./tableAt";
import { turnCase } from "./turnCase";


/**
 * Moments that join two acts of a scene: a listener who answers a speaker, a cup that is cleared
 * away, a look back from a stand, on a walk, on a run and before a turn, and somebody who comes up
 * to a dog when they are called.
 *
 * All places, degrees and seconds are chosen.
 *
 * @todo The words of the speaker wait for speech in a staging. The jaw moves until then.
 */
export function sceneCases(): readonly IStagedCase[] {
  return [answered("look"), answered("still"), answered("acknowledge"), cleared(), clearedOnto(), glancedBack(), ...glancedOnTheWay(), turnedBack(), cameTo("touch"), cameTo("stand")];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** Metres to the left, up and ahead of the origin, behind the right shoulder of whoever stands there, and beside a way ahead. */
const BEHIND = { x: -1.5, y: 1.6, z: -1 } as const;
const BESIDE = { x: -2.5, y: 1.6, z: 0.2 } as const;

/** The speaker talks from the first half second on, and half a second later the listener answers. */
function answered(answer: "look" | "still" | "acknowledge"): IStagedCase {
  const [cue, count, cycle, degrees] = [0.8, 2, 0.5, 9] as const;
  const face = onPart("b", "noseBridge");
  const jaw = (when: number, value: number) => ({ when, values: [{ of: "jawOpen", value }] as const });
  const nod = (value: number): playRows.IShown => ({ "head.flexion": value, "neck.flexion": value / 2 });
  const nods: number = cue + 0.6;
  return companyCase(`scene-respond-${answer}`, {
    seconds: 3.4, persons: [{ id: "a" }, { id: "b", at: { x: 0.8, y: 0, z: 1.5 }, facing: 180 }],
    does: () => [
      AutoMovieMotionPosture.play({ id: "talks", location: here(), from: BEGIN, body: "b", pace: { type: "eased" }, keys: [jaw(0, 0), jaw(0.15, 0.25), jaw(0.15, 0.08), jaw(0.2, 0.3), jaw(0.2, 0.1), jaw(0.2, 0.25), jaw(0.25, 0)] }),
      ...(answer === "still" ? [seen.moved("head", STAGE_START.id, [STAGE_START.id, "talks/end"], { most: 0.001 })] : [
        // The head turns to the speaker, so that nods stay free, and the eyes stay on them.
        AutoMovieMotionPosture.show({ id: "turns", location: here(), from: at(STAGE_START.id, cue), bends: [{ coordinate: { body: "a", of: "head", axis: "twist" }, value: 16, spread: 3 }, { coordinate: { body: "a", of: "neck", axis: "twist" }, value: 9, spread: 3 }], arrives: 0.35, lasts: answer === "look" ? 0.6 : null }),
        AutoMovieMotionAttention.eyes({ body: "a", id: "sees", location: here(), from: at(STAGE_START.id, cue), toward: face, arrives: 0.35, lasts: answer === "look" ? 0.6 : null }),
        seen.turned("head", "chest", "turns/arrival", { least: 15, most: 35 }),
      ]),
      ...(answer === "acknowledge" ? [
        playRows("nods", nods, [[0, nod(0)], ...Array.from({ length: count }, (): readonly playRows.IRow[] => [[cycle / 2, nod(degrees)], [cycle / 2, nod(0)]]).flat()]),
        ...Array.from({ length: count }, (_, index) => promised(`nod ${index} is seen`, here(), at(`nods/key${2 * index + 1}`), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: onPart("a", "head"), axisB: AXES.up }, { least: degrees })),
      ] : []),
    ],
  });
}

const cup = (place: { readonly x: number; readonly y: number; readonly z: number }): IPlacedModel => placeModel({ declaration: AutoMovieArchetypePourVessel.create({ location: here(), kind: "cup", id: "cup" }, 1), at: place });
const handle = () => barGrip.join("right", { on: onPart("cup", "handle"), radius: 0.006, turn: 180, hold: "firm" });

/** A cup is taken by its handle, lifted and set down 20 cm to the right. */
function cleared(): IStagedCase {
  const [x, y, z] = [-0.1, 0.9, 0.4] as const;
  return companyCase("scene-clear-away", {
    seconds: 3.2, boxes: [tableAt({ x: -0.1, y, z: 0.45 })], things: () => [cup({ x, y, z })],
    does: () => [
      propAct.takes({ id: "takes", from: BEGIN, thing: "cup", grip: handle(), lies: worldAt({ x, y, z }), arrives: 0.45, clear: 0.08, holds: at("puts/leaves"), carry: propAct.comes(onPart("cup"), worldAt({ x, y: y + 0.08, z }), 0.35, propAct.nearly(5)) }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "cup", on: worldAt({ x: x - 0.2, y, z }), arrives: 0.45, releases: 0.12 }),
      seen.moved(onPart("cup"), STAGE_START.id, "puts/end", { least: 0.199, most: 0.201 }, AXES.right), seen.apart(onPart("cup", "handle"), "rightPalm", "puts/end", { least: 0.1 }),
    ],
  });
}

/** The cup is taken from a table at the side, goes along on a walk and stands on a plinth afterwards. */
function clearedOnto(): IStagedCase {
  const [place, height] = [{ x: -0.45, y: 0.9, z: 0.25 }, 0.85] as const;
  const walk = { step: 0.45, steps: 5, seconds: 0.6 } as const;
  const far: number = walk.step * (walk.steps - 1);
  const surface = onPart("plinth", "surface");
  return companyCase("scene-clear-away-receptacle", {
    seconds: 0.3 + 0.6 + 0.15 + 0.5 + goesAlong.lasts(walk) + 1.6, persons: [{ id: "a", moves: true }], boxes: [tableAt(place, { x: 0.12, z: 0.12 })],
    things: () => [
      cup(place), placeModel({ declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "plinth", kind: "wood", height, width: 0.3, depth: 0.3, mass: 15 }), at: { x: -0.15, y: 0, z: far + 0.45 }, fixed: true }),
    ],
    does: () => [
      standsUntil("a", at("walks/begin")), goesAlong({ id: "walks", from: at("takes/end"), carries: ["cup"], ...walk }),
      propAct.takes({
        id: "takes", from: BEGIN, thing: "cup", grip: handle(), lies: worldAt(place), arrives: 0.6, clear: 0.08, holds: at("puts/leaves"), stays: at("walks/end"),
        carry: propAct.comes(onPart("cup"), shifted(onPart("a", "chest"), { x: -0.15, y: -0.2, z: 0.34 }), 0.5, propAct.nearly(10)),
      }),
      propAct.puts({ id: "puts", from: at("walks/end"), thing: "cup", on: surface, arrives: 0.6, releases: 0.12, returns: null }), propAct.passes("hand hangs", at("puts/leaves"), [handHangs("right", 0.6)]),
      seen.moved("hips", STAGE_START.id, "walks/end", { least: far - 0.08, most: far + 0.08 }, AXES.ahead), seen.apart(onPart("cup"), surface, "hand hangs/end", { most: 0.001 }), seen.apart(onPart("cup", "handle"), "rightPalm", "hand hangs/end", { least: 0.1 }),
    ],
  });
}

/** The trunk turns to the right with the head, and both eyes are on a place. */
function glances(from: number, toward: IAutoMovieFrameReference, twist: playRows.IShown, lasts: number): readonly IAutoMovieStagingStatement[] {
  const glance = { location: here(), from: at(STAGE_START.id, from), toward, arrives: 0.35, lasts } as const;
  return [
    playRows("trunk turns", from, [[0, still(twist)], [0.35, twist], [lasts, twist], [0.35, still(twist)]]), AutoMovieMotionReach.look({ ...glance, id: "head turns", frame: onPart("a", "head"), axis: AXES.ahead, within: 25 }), AutoMovieMotionAttention.eyes({ ...glance, body: "a", id: "sees" }),
    // The head comes back with the trunk.
    propAct.passes("head comes back", at("head turns/end"), [propAct.comes(onPart("a", "head"), shifted(onPart("a", "chest"), { y: 0.27 }), 0.4, { x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnX: ABOUT, turnY: ABOUT, turnZ: ABOUT })]),
    seen.turned("head", "hips", "head turns/arrival", { least: -130, most: -40 }),
  ];
}

/** Both feet stay while the eyes reach what is behind the right shoulder. */
function glancedBack(): IStagedCase {
  return companyCase("scene-look-back-planted", { seconds: 2.4, does: () => glances(0.75, worldAt(BEHIND), { "chest.twist": -28, "spine.twist": -14 }, 0.6) });
}

/** Somebody who goes on looks at a place that the way leaves behind. */
function glancedOnTheWay(): readonly IStagedCase[] {
  const twist: playRows.IShown = { "chest.twist": -15, "spine.twist": -8 };
  const walk = { step: 0.6, steps: 9, seconds: 0.5 } as const;
  const steps = runWay.paced([[0.6, 0.3, 0.05], [0.8, 0.28, 0.08], [0.95, 0.27, 0.1], [0.95, 0.27, 0.1], [0.95, 0.27, 0.1], [0.95, 0.27, 0.1], [0.95, 0.27, 0.1]]);
  const on = (from: string, to: string, least: number, most: number) => seen.moved("hips", from, to, { least, most }, AXES.ahead);
  return [
    companyCase("scene-look-back-walk", {
      seconds: goesAlong.lasts(walk) + 0.5, persons: [{ id: "a", moves: true }],
      // The look costs the walker nothing of the way.
      does: () => [goesAlong({ id: "goes", from: STAGE_START, ...walk }), ...glances(1.4, worldAt(BESIDE), twist, 0.6), on("goes/land3", "goes/land5", 2 * walk.step * 0.93, 2 * walk.step * 1.07), on(STAGE_START.id, "goes/land9", 4.7, 4.9)],
    }),
    companyCase("scene-look-back-run", {
      seconds: runWay.lasts({ steps }) + 0.1, persons: [{ id: "a", moves: true }], does: () => [runWay.runs({ steps, by: "scene" }), ...glances(1.1, worldAt(BESIDE), twist, 0.6), on("goes/land3", "goes/land5", 1.9 * 0.93, 1.9 * 1.07)],
    }),
  ];
}

/** The eyes go first, the feet turn after them, and the eyes are still on the same place when the body faces the other way. */
function turnedBack(): IStagedCase {
  const place = worldAt(BEHIND);
  return turnCase("scene-look-back-turn", {
    back: null, steps: [["right", -75, 0.5], ["left", -100, 0.5], ["right", -180, 0.5], ["left", -180, 0.5]],
    also: [
      AutoMovieMotionReach.look({ id: "head turns", location: here(), from: STAGE_START, frame: onPart("a", "head"), axis: AXES.ahead, toward: place, within: 30, arrives: 0.45, lasts: null }), AutoMovieMotionAttention.eyes({ body: "a", id: "sees", location: here(), from: STAGE_START, toward: place, arrives: 0.45, lasts: null }),
      seen.past("rightUpperArm", "leftUpperArm", AXES.left, "turns/closed", { least: 0.25 }), seen.turned("chest", worldAt({ x: 0, y: 0, z: 0 }), "turns/loaded", { least: -45, most: 10 }),
    ],
  });
}

/** The call sounds, the person comes up to the lead of the dog and stops half a metre before it. One pats it, and one only stands there. */
function cameTo(answer: "touch" | "stand"): IStagedCase {
  const [call, gap, pats] = [0.5, 0.5, 2] as const;
  const lead = onPart("dog", "lead");
  // The lead runs level to the right of whoever comes, and its site looks up. Its +Z then comes toward them.
  const sole = (side: AutoMovieHumanSide): IAutoMovieFrameReference => ({ type: "projected", from: shifted(lead, { x: side === "left" ? -0.1 : 0.1, z: gap + 0.06 }, turnedBy("y", 180)), onto: ["ground"] });
  /** A share of the way there. */
  const step = (side: AutoMovieHumanSide, share: number): stepsTo.IStep => ({ side, to: { type: "between", members: [{ frame: facing(held(onPart("a", `${side}Sole`), STAGE_START)), weight: 1 - share }, { frame: sole(side), weight: share }] } });
  const way: Pick<stepsTo.IWay, "steps" | "seconds"> = { steps: [step("right", 0.33), step("left", 0.67), { side: "right", to: sole("right") }, { side: "left", to: sole("left") }], seconds: 0.6 };
  const across = (part: string) => seen.past(part, lead, AXES.back, "comes/land4", { least: gap - 0.1, most: gap + 0.1 });
  const patted: IAutoMovieFrameReference = shifted(lead, { y: 0.005 });
  const pat = (when: number): propAct.IPressed => [patted, when, 0.12];
  const does: readonly IAutoMovieStagingGroup[] = answer === "stand" ? [] : [propAct.presses("pats", at("comes/end"), "rightPalm", [pat(1), ...Array.from({ length: pats - 1 }, () => pat(0.28))], { clear: 0.08, hold: propAct.nearly(35) }), propAct.passes("hand hangs", at("pats/end", 0.2), [handHangs("right", 0.8)])];
  return companyCase(`scene-dog-partner-${answer}`, {
    seconds: call + stepsTo.lasts(way) + (answer === "touch" ? 3.2 : 0.8), persons: [{ id: "a", moves: true }],
    things: () => [placeModel({
      declaration: AutoMovieArchetypeDog.create({ location: here(), id: "dog", mass: AutoMovieArchetypeDog.REFERENCE.mass, collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 } }, 1), at: { x: 0, y: 0, z: 2 }, facing: 180, fixed: true,
    })],
    does: () => [
      { ...after("call", STAGE_START, call), location: here() }, standsUntil("a", at("call")), stepsTo({ id: "comes", from: at("call"), ...way }), ...does, across("sternum"),
      ...(answer === "touch" ? [seen.moved("rightPalm", "pats/leave0", "pats/contact1", { most: 0.12 })] : (["leftPalm", "rightPalm"] as const).map((palm) => seen.apart(palm, lead, ["comes/begin", "comes/end"], { least: 0.15 }))),
    ],
  });
}

const ABOUT = { type: "bounded", least: -12, most: 12 } as const;

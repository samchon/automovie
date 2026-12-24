import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { grooves } from "./grooves";
import { handAt } from "./handAt";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { still } from "../../../internal/expression/still";
import { swimWay } from "./swimWay";

/**
 * Swimmers in water that bears them and resists every limb: strokes that go on, strokes against a
 * flow that keep the place, treading, floating at the surface and below it, and one who loses the
 * rhythm.
 *
 * All places, degrees and seconds are chosen unless a source stands beside them. The way of the
 * hips is stated too, and the report tells how much of it the strokes do not carry.
 */
export function swimCases(): readonly IStagedCase[] {
  return [crawls("swim-frontCrawl", 3, false), crawls("swim-surface-in-place-frontCrawl", 2, true), flies(), treads("swim-treadWater", 3), treads("swim-tread-water", 2), floats(), falters(), drifts(), pulls()];
}

const { SURFACE, WATER } = swimWay;
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Entry, reach, catch, pull, push, exit and the way over the water of the left arm of a front crawl. */
const CRAWL: readonly [swimWay.IStroke, ...swimWay.IStroke[]] = [
  { share: 0.05, out: 0.12, up: 0.66, ahead: 0.08, fingers: { x: 0, y: 1, z: 0.2 }, palm: AXES.ahead },
  { share: 0.2, out: 0.14, up: 0.72, ahead: 0.1, fingers: { x: 0, y: 1, z: 0.2 }, palm: AXES.ahead },
  { share: 0.35, out: 0.2, up: 0.5, ahead: 0.4, fingers: { x: 0, y: 0.35, z: 0.94 }, palm: { x: 0, y: -1, z: 0.35 } },
  { share: 0.5, out: 0.08, up: 0.1, ahead: 0.42, fingers: { x: -0.2, y: 0, z: 1 }, palm: { x: 0, y: -1, z: 0 } },
  { share: 0.63, out: 0.2, up: -0.3, ahead: 0.12, fingers: { x: 0, y: -0.6, z: 0.8 }, palm: { x: 0, y: -0.8, z: -0.6 } },
  { share: 0.72, out: 0.26, up: -0.26, ahead: -0.1, fingers: { x: 0, y: -1, z: 0 }, palm: { x: -1, y: 0, z: 0 } },
  { share: 0.87, out: 0.4, up: 0.22, ahead: -0.08, fingers: { x: 0.2, y: 0.3, z: 1 }, palm: { x: 0, y: -1, z: 0.3 } },
];

/** One arm after the other with six beats of the legs in a cycle. The body rolls to the arm that reaches, and the head turns to the right for a breath. */
function crawls(name: string, count: number, inPlace: boolean): IStagedCase {
  const cycles: swimWay.ICycles = { begins: 0.3, seconds: 1.4, count };
  /** Metres of a cycle. */
  const stride: number = 1.8;
  const total: number = cycles.begins + count * cycles.seconds;
  const [deep, roll] = [0.12, 28] as const;
  const z = (share: number): number => (inPlace ? 0 : share * stride);
  const kick = (hip: number, knee: number, side: AutoMovieHumanSide): playRows.IShown => ({ [`${side}UpperLeg.flexion`]: hip, [`${side}LowerLeg.flexion`]: knee, [`${side}Foot.flexion`]: -35 });
  const beat = (side: AutoMovieHumanSide): grooves.IVoice => (side === "left" ? [[0, kick(14, 6, side)], [0.5, kick(-8, 22, side)], [1, kick(14, 6, side)]] : [[0, kick(-8, 22, side)], [0.5, kick(14, 6, side)], [1, kick(-8, 22, side)]]);
  const looks = (degrees: number): playRows.IShown => ({ "head.twist": 0.6 * degrees, "neck.twist": 0.4 * degrees });
  const palmAt = (side: AutoMovieHumanSide, share: number, within: { readonly least?: number; readonly most?: number }): readonly IAutoMovieStagingStatement[] =>
    Array.from({ length: count - 1 }, (_, cycle) => promised(`the ${side} palm at ${share} of cycle ${cycle + 1}`, here(), swimWay.moment(cycles, cycle, share), { type: "distance", from: SURFACE, to: onPart("a", `${side}Palm`), along: AXES.up }, within));
  return companyCase(name, {
    seconds: total, persons: [], things: (person) => [swimWay.placed(person, "prone", deep)],
    does: () => [
      // Somebody who swims in place has the water flow toward them as fast as they swim.
      swimWay.water(inPlace ? stride / cycles.seconds : 0),
      swimWay.goes("prone", [
        { at: 0, deep }, { at: cycles.begins, deep, roll: -0.5 * roll },
        ...Array.from({ length: count }, (_, cycle) => [[0.2, -roll], [0.7, roll], [1, -0.5 * roll]].map(([share, degrees]) => ({ at: cycles.begins + (cycle + share!) * cycles.seconds, z: z(cycle + share!), deep, roll: degrees! }))).flat(),
      ]),
      ...swimWay.strokes(CRAWL, cycles, 0.5), grooves.run({ id: "kicks", from: STAGE_START, seconds: cycles.seconds / 3, count: Math.ceil((3 * total) / cycles.seconds) }, [beat("left"), beat("right")]),
      // The mouth comes up beside the arm that leaves the water.
      grooves.run({ id: "breathes", from: at(STAGE_START.id, cycles.begins), seconds: cycles.seconds, count }, [[[0, looks(-20)], [0.22, looks(-60)], [0.45, looks(0)], [0.8, looks(0)], [1, looks(-20)]]]),
      ...palmAt("left", 0.5, { most: -0.2 }), ...palmAt("left", 0.87, { least: 0 }), ...palmAt("right", 0.37, { least: 0 }), ...palmAt("right", 1, { most: -0.2 }),
      promised("the hips have come as far as stated", here(), at(STAGE_START.id, total), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AXES.ahead }, { least: z(count) - 0.05, most: z(count) + 0.05 }), immersed(total),
    ],
  });
}

/** Both arms at once with two kicks of both legs in a cycle, one as they enter and one as they push. */
function flies(): IStagedCase {
  const cycles: swimWay.ICycles = { begins: 0.3, seconds: 1.2, count: 2 };
  const [deep, stride] = [0.16, 1.9] as const;
  const total: number = cycles.begins + cycles.count * cycles.seconds;
  const kick = (hip: number, knee: number): playRows.IShown => ({ ...Object.fromEntries(SIDES.flatMap((side) => [[`${side}UpperLeg.flexion`, hip], [`${side}LowerLeg.flexion`, knee], [`${side}Foot.flexion`, -35]])), "spine.flexion": hip / 3 });
  const rows: readonly [swimWay.IStroke, ...swimWay.IStroke[]] = [
    { share: 0.05, out: 0.2, up: 0.68, ahead: 0.06, fingers: { x: 0, y: 1, z: 0.15 }, palm: AXES.ahead },
    { share: 0.2, out: 0.36, up: 0.6, ahead: 0.16, fingers: { x: 0.4, y: 1, z: 0.3 }, palm: { x: 0.4, y: -0.4, z: 1 } },
    { share: 0.38, out: 0.1, up: 0.12, ahead: 0.42, fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: 0, y: -1, z: 0 } },
    { share: 0.52, out: 0.22, up: -0.3, ahead: 0.1, fingers: { x: 0, y: -0.6, z: 0.8 }, palm: { x: 0, y: -0.8, z: -0.6 } },
    { share: 0.6, out: 0.36, up: -0.22, ahead: -0.08, fingers: { x: 0.3, y: -1, z: 0 }, palm: { x: -1, y: -0.3, z: 0 } },
    { share: 0.8, out: 0.64, up: 0.28, ahead: -0.1, fingers: { x: 1, y: 0.2, z: 0 }, palm: AXES.ahead },
  ];
  return companyCase("swim-butterfly", {
    seconds: total, persons: [], things: (person) => [swimWay.placed(person, "prone", deep)],
    does: () => [
      swimWay.water(),
      swimWay.goes("prone", [
        { at: 0, deep }, { at: cycles.begins, deep, pitch: -6 },
        ...Array.from({ length: cycles.count }, (_, cycle) => [[0.12, 0.08, -14], [0.4, 0.2, 4], [0.65, 0.16, 16], [1, 0.16, -6]].map(([share, below, pitch]) => ({ at: cycles.begins + (cycle + share!) * cycles.seconds, z: (cycle + share!) * stride, deep: below!, pitch: pitch! }))).flat(),
      ]),
      ...swimWay.strokes(rows, cycles),
      grooves.run({ id: "kicks", from: at(STAGE_START.id, cycles.begins), seconds: cycles.seconds, count: cycles.count }, [[[0, kick(-6, 40)], [0.12, kick(24, 4)], [0.35, kick(-6, 45)], [0.55, kick(22, 4)], [1, kick(-6, 40)]]]),
      ...SIDES.map((side) => promised(`the ${side} palm goes over the water`, here(), swimWay.moment(cycles, 0, 0.8), { type: "distance", from: SURFACE, to: onPart("a", `${side}Palm`), along: AXES.up }, { least: 0 })),
      promised("the hips have come as far as stated", here(), at(STAGE_START.id, total), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AXES.ahead }, { least: 2 * stride - 0.05 }), immersed(total),
    ],
  });
}

/**
 * Upright with the chin over the water, by legs that go round in turn and hands that scull.
 *
 * The degrees of the legs are the mean of twelve water polo players who held themselves high out
 * of the water, each as two sines about a mean with their phases in radians (Oliveira, University
 * of Edinburgh, Figures 5.1 and 5.7, https://era.ed.ac.uk/handle/1842/15782). The hands go 0.21 m
 * sideways in the same time (Gomes et al. 2014,
 * https://www.scielo.br/j/motriz/a/rcF4g5vvqQYXK8qMZx8jZ4h/).
 */
function treads(name: string, count: number): IStagedCase {
  const [deep, seconds, begins, parts] = [0.5, 0.51, 0.5, 12] as const;
  const waved = (mean: number, sines: readonly (readonly [amplitude: number, phase: number])[]) => (turned: number): number => sines.reduce((sum, [amplitude, phase], index) => sum + amplitude * Math.sin((index + 1) * turned + phase), mean);
  const legs = { "UpperLeg.flexion": waved(46.9, [[14.7, -0.21], [1.6, -2.25]]), "UpperLeg.twist": waved(-20.3, [[13.5, -0.04], [9.8, -1.2]]), "LowerLeg.flexion": waved(91.3, [[49.5, -1.62], [3, -1.41]]), "Foot.flexion": waved(-21.8, [[22.9, -2.87], [5.3, -2.36]]) };
  const kicked = (side: AutoMovieHumanSide, share: number): playRows.IShown => {
    const turned: number = 2 * Math.PI * (share + (side === "left" ? 0 : 0.5));
    return { ...Object.fromEntries(Object.entries(legs).map(([joint, degrees]) => [`${side}${joint}`, degrees(turned)])), [`${side}UpperLeg.abduction`]: 34 };
  };
  const round = (side: AutoMovieHumanSide): grooves.IVoice => {
    const [first, second, ...others] = Array.from({ length: parts + 1 }, (_, index): grooves.IKey => [index / parts, kicked(side, index / parts)]);
    return [first!, second!, ...others];
  };
  // Two cycles bring the legs into the kick, and those that count follow them.
  const cycles: swimWay.ICycles = { begins, seconds, count: count + 2 };
  const total: number = begins + cycles.count * seconds;
  const palm = (share: number, out: number, tilt: number): swimWay.IStroke => ({ share, out, up: 0.02, ahead: 0.36, fingers: { x: 0.5, y: 0, z: 1 }, palm: { x: tilt, y: -1, z: 0 } });
  /** One knee is straightest while the other one is most bent. */
  const knee = (side: AutoMovieHumanSide, share: number, within: { readonly least?: number; readonly most?: number }) =>
    promised(`the ${side} knee at ${share} of the kick`, here(), swimWay.moment(cycles, 2, share), { type: "coordinate", coordinate: { body: "a", of: `${side}LowerLeg`, axis: "flexion" } }, within);
  return companyCase(name, {
    seconds: total, persons: [], things: (person) => [swimWay.placed(person, "upright", deep)],
    does: () => [
      swimWay.water(), swimWay.goes("upright", [{ at: 0, deep }, { at: total, deep }]), grooves.run({ id: "kicks", from: at(STAGE_START.id, begins), seconds, count: cycles.count }, [round("left"), round("right")]),
      // The palms look a little to where they go.
      ...swimWay.strokes([palm(0.25, 0.4, -0.3), palm(0.5, 0.3, 0), palm(0.75, 0.4, 0.3), palm(1, 0.51, 0)], cycles),
      knee("left", 0, { most: 90 }), knee("right", 0, { least: 90 }), knee("left", 0.5, { least: 90 }), knee("right", 0.5, { most: 90 }),
      promised("the chin stays over the water", here(), { type: "interval", from: at(STAGE_START.id, begins), to: at(STAGE_START.id, total) }, { type: "distance", from: SURFACE, to: onPart("a", "chin"), along: AXES.up }, { least: 0 }), immersed(total),
    ],
  });
}

/** On the back with both arms out. No way is stated, and the water alone bears the body. */
function floats(): IStagedCase {
  const seconds: number = 4;
  return companyCase("swim-floating", {
    seconds, persons: [], things: (person) => [swimWay.placed(person, "supine", 0.12)],
    does: () => [
      swimWay.water(), playRows("spreads", 0.1, [[0, still(SPREAD)], [0.8, SPREAD], [seconds - 0.9, SPREAD]]),
      propAct.brings("arms go out", at(STAGE_START.id, 0.1), both((side) => propAct.comes(onPart("a", `${side}Palm`), handAt(side, { out: 0.62, up: 0.3, ahead: 0, fingers: { x: 1, y: 0.2, z: 0 }, palm: AXES.ahead }), 1, propAct.nearly(30))), seconds - 1.1),
      promised("the nose stays over the water", here(), { type: "interval", from: at(STAGE_START.id, 1), to: at(STAGE_START.id, seconds) }, { type: "distance", from: SURFACE, to: onPart("a", "nose"), along: AXES.up }, { least: 0 }), immersed(seconds),
    ],
  });
}

/** The legs hang, the arms press on the water beside the head, and the mouth goes under and comes up again. */
function falters(): IStagedCase {
  const cycles: swimWay.ICycles = { begins: 0.3, seconds: 1.6, count: 2 };
  const total: number = cycles.begins + cycles.count * cycles.seconds;
  const kick = (side: AutoMovieHumanSide, hip: number, knee: number): playRows.IShown => ({ [`${side}UpperLeg.flexion`]: hip, [`${side}LowerLeg.flexion`]: knee, [`${side}Foot.flexion`]: -20 });
  const mouth = (share: number, within: { readonly least?: number; readonly most?: number }) => promised(`the mouth at ${share} of a cycle`, here(), swimWay.moment(cycles, 1, share), { type: "distance", from: SURFACE, to: onPart("a", "mouth"), along: AXES.up }, within);
  return companyCase("swim-surface-in-place-falter", {
    seconds: total, persons: [], things: (person) => [swimWay.placed(person, "upright", 0.6)],
    does: () => [
      swimWay.water(),
      swimWay.goes("upright", [
        { at: 0, deep: 0.6 }, { at: cycles.begins, deep: 0.6, pitch: 5 },
        ...Array.from({ length: cycles.count }, (_, cycle) => [[0.35, 0.8, 12], [0.7, 0.54, 4], [1, 0.62, 6]].map(([share, deep, pitch]) => ({ at: cycles.begins + (cycle + share!) * cycles.seconds, deep: deep!, pitch: pitch!, roll: share === 0.35 ? 6 : -4 }))).flat(),
      ]),
      // Both hands slap down in turn, and what they press on gives way.
      ...swimWay.strokes([
        { share: 0.2, out: 0.42, up: 0.5, ahead: 0.24, fingers: { x: 0.5, y: 1, z: 0.4 }, palm: AXES.ahead }, { share: 0.45, out: 0.48, up: 0.22, ahead: 0.32, fingers: { x: 0.6, y: 0.1, z: 1 }, palm: { x: 0, y: -1, z: 0 } },
        { share: 0.7, out: 0.38, up: -0.18, ahead: 0.2, fingers: { x: 0.3, y: -0.4, z: 1 }, palm: { x: 0, y: -1, z: -0.4 } }, { share: 0.9, out: 0.3, up: 0.1, ahead: 0.3, fingers: { x: 0.3, y: 1, z: 0.5 }, palm: AXES.ahead },
      ], cycles, 0.3),
      grooves.run({ id: "kicks", from: at(STAGE_START.id, cycles.begins), seconds: cycles.seconds / 2, count: 2 * cycles.count }, [
        [[0, kick("left", 40, 70)], [0.5, kick("left", 5, 20)], [1, kick("left", 40, 70)]], [[0, kick("right", 8, 25)], [0.6, kick("right", 35, 60)], [1, kick("right", 8, 25)]],
      ]),
      playRows("tips the head", 0.1, [[0, still(BACK)], [0.4, BACK], [total - 0.5, BACK]]), mouth(0.35, { most: 0 }), mouth(0.7, { least: 0 }), immersed(total),
    ],
  });
}

/** On the front below the surface with loose limbs. The water alone bears the body. */
function drifts(): IStagedCase {
  return companyCase("swim-immersed-float", {
    seconds: 1, persons: [], things: (person) => [swimWay.placed(person, "prone", 0.8)],
    does: () => [
      swimWay.water(), propAct.brings("arms go ahead", STAGE_START, both((side) => propAct.comes(onPart("a", `${side}Palm`), handAt(side, { out: 0.3, up: 0.45, ahead: 0.36, fingers: { x: 0.2, y: 1, z: 0.7 }, palm: { x: 0, y: -0.6, z: 1 } }), 0.8, propAct.nearly(40))), 0.2), ...below(1),
    ],
  });
}

/** One stroke of the breast below the surface: the hands press out, in and ahead again, and the legs are drawn up and kick. */
function pulls(): IStagedCase {
  const cycles: swimWay.ICycles = { begins: 0.2, seconds: 1, count: 1 };
  const total: number = cycles.begins + cycles.seconds;
  const [deep, stride] = [0.8, 0.9] as const;
  const legs = (hip: number, out: number, knee: number, foot: number): playRows.IShown => Object.fromEntries(SIDES.flatMap((side) => [[`${side}UpperLeg.flexion`, hip], [`${side}UpperLeg.abduction`, out], [`${side}LowerLeg.flexion`, knee], [`${side}Foot.flexion`, foot]]));
  return companyCase("swim-immersed-breaststroke", {
    seconds: total, persons: [], things: (person) => [swimWay.placed(person, "prone", deep)],
    does: () => [
      swimWay.water(), swimWay.goes("prone", [{ at: 0, deep }, { at: cycles.begins, deep }, { at: cycles.begins + 0.4, deep, z: 0.34 }, { at: cycles.begins + 0.65, deep, z: 0.46 }, { at: total, deep, z: stride }]),
      ...swimWay.strokes([
        { share: 0.2, out: 0.42, up: 0.5, ahead: 0.16, fingers: { x: 0.6, y: 1, z: 0.3 }, palm: { x: 0.6, y: -0.6, z: 0.8 } }, { share: 0.4, out: 0.2, up: 0.1, ahead: 0.38, fingers: { x: -0.3, y: 0.2, z: 1 }, palm: { x: -0.6, y: -1, z: 0 } },
        { share: 0.55, out: 0.06, up: 0.16, ahead: 0.3, fingers: { x: 0, y: 1, z: 0.4 }, palm: { x: -1, y: 0, z: 0 } }, { share: 0.85, out: 0.06, up: 0.72, ahead: 0.06, fingers: { x: 0, y: 1, z: 0 }, palm: AXES.ahead }, { share: 1, out: 0.06, up: 0.74, ahead: 0.04, fingers: { x: 0, y: 1, z: 0 }, palm: AXES.ahead },
      ], cycles),
      // The feet are turned up as they push, and straight at the end.
      playRows("kicks", cycles.begins, [[0, legs(0, 2, 2, -30)], [0.35, legs(6, 6, 30, -10)], [0.3, legs(45, 24, 118, 15)], [0.18, legs(20, 30, 60, 10)], [0.17, legs(0, 2, 4, -35)]]),
      promised("the heels are drawn up", here(), at("kicks/key2"), { type: "distance", from: onPart("a", "seat"), to: onPart("a", "leftHeel") }, { most: 0.5 }), promised("the stroke carries it on", here(), at(STAGE_START.id, total), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AXES.ahead }, { least: stride - 0.05 }),
      ...below(total),
    ],
  });
}

/** The hips end below the surface. */
function immersed(seconds: number): IAutoMovieStagingStatement {
  return promised("the hips end in the water", here(), at(STAGE_START.id, seconds), { type: "distance", from: SURFACE, to: onPart("a"), along: AXES.up }, { most: 0, least: -WATER });
}

/** Nothing of the body comes up to the surface. */
function below(seconds: number): readonly IAutoMovieStagingStatement[] {
  return ["headBack", "upperBack", "seat"].map((part) => promised(`${part} stays below the surface`, here(), { type: "interval", from: STAGE_START, to: at(STAGE_START.id, seconds) }, { type: "distance", from: SURFACE, to: onPart("a", part), along: AXES.up }, { most: -0.1 }));
}

function both<T>(of: (side: AutoMovieHumanSide) => T): readonly [T, T] {
  return [of("left"), of("right")];
}

/** The legs of somebody who floats, and a head that lies in the neck. */
const SPREAD: playRows.IShown = { "leftUpperLeg.abduction": 14, "rightUpperLeg.abduction": 14, "leftLowerLeg.flexion": 12, "rightLowerLeg.flexion": 12, "head.flexion": -8 };
const BACK: playRows.IShown = { "head.flexion": -22, "neck.flexion": -14, jawOpen: 0.5 };

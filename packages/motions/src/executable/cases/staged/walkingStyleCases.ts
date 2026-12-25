import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FACES } from "../../../internal/expression/FACES";
import { facing } from "../../../internal/statement/facing";
import { tilted } from "../../../internal/whole-body/tilted";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import type { fingerBends } from "./fingerBends";
import type { handAt } from "./handAt";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { walkCase } from "./walkCase";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";

/**
 * Walks that differ in the length, time and place of their steps, in what the arms do and in how
 * the body is carried.
 *
 * All metres, degrees and seconds are chosen. The speeds of a slow, a usual and a fast walk are
 * near 0.8, 1.5 and 1.7 m/s.
 *
 * Steps with a flight, as in a run and a skip, are among `gaitCases` and `conditioningCases`.
 */
export function walkingStyleCases(): readonly IStagedCase[] {
  return [...quiet(), ...brisk(), ...weary(), ...unsteady(), ...handsOn()];
}

/** Walks with both palms or the back of a hand on the own body, and one on feet that point out. */
function handsOn(): readonly IStagedCase[] {
  const both = (part: string): walkCase.IStyle["meets"] => SIDES.map((side) => [`${side}Palm`, facing(onPart("a", `${side}${part}`)), tilted(50)]);
  const eased = { hands: () => ({ fingers: FINGERS.eased }) } as const;
  const stays = (part: string, on: string): IAutoMovieStagingStatement =>
    promised(`the ${part} stays on the ${on}`, here(), during(at("walk/land2"), at("walk/land4")), { type: "distance", from: onPart("a", on), to: onPart("a", part) }, { most: limbs.leg(0.053) });
  const each = (part: string): readonly IAutoMovieStagingStatement[] => SIDES.map((side) => stays(`${side}Palm`, `${side}${part}`));
  return [
    walkCase("hands-in-pockets", { step: 0.6, seconds: 0.62, ...eased, meets: both("PocketFront"), wears: { ...FACES.content, "chest.flexion": 4 }, also: each("PocketFront") }),
    walkCase("hands-on-hips", { step: 0.62, seconds: 0.6, ...eased, meets: both("Hip"), wears: { ...FACES.stern, "chest.flexion": -3 }, also: each("Hip") }),
    walkCase("holds-ribs", { step: 0.36, seconds: 0.62, shared: 0.4, lifts: 0.027, ...eased, meets: [["rightPalm", facing(onPart("a", "leftRibs")), tilted(60)]], wears: { ...FACES.pained, "spine.flexion": 12, "neck.flexion": 4 }, also: [stays("rightPalm", "leftRibs")] }),
    // One hand holds the other one behind the loins.
    walkCase("hands-behind-back", { step: 0.55, seconds: 0.68, ...eased, meets: [["leftHandBack", facing(onPart("a", "lowerBack")), tilted(50)], ["rightHandBack", facing(onPart("a", "leftPalm")), tilted(50)]], wears: { ...FACES.thoughtful, "neck.flexion": 6 }, also: [stays("leftHandBack", "lowerBack"), stays("rightHandBack", "leftPalm")] }),
    walkCase("toes-out", { step: 0.55, seconds: 0.6, wide: 0.03, toes: 25, ...swings([10, 12, 4]) }),
  ];
}

/** Walks at leisure, or unheard. */
function quiet(): readonly IStagedCase[] {
  const stroll = { step: 0.55, seconds: 0.67 };
  const timid = { step: 0.42, seconds: 0.52, steps: 7 };
  const retreat = { step: 0.38, seconds: 0.46 };
  const low: handAt.IPlace = { ...limbs.reach(0.397, -0.328, 0.362), fingers: { x: 0.2, y: 0.1, z: 1 }, palm: { x: 0, y: -1, z: 0 } };
  return [
    walkCase("tiptoe", {
      step: 0.46, seconds: 0.57, balls: true, lowers: 0.002, ...swings([5, 12, 3], { out: 0.414 }), wears: { ...FACES.alert, "neck.flexion": 4 }, also: heelsUp(),
    }),
    walkCase("stroll", {
      ...stroll, ...swings([12, 15, 5]), wears: { ...FACES.content, "chest.flexion": -2 },
      // It looks to the left and then to the right.
      also: [glances(walkCase.BEGIN + 0.5, 0.7, [20, -20])],
    }),
    // Two quick looks aside, for which the eyes go on where the head stops.
    walkCase("timid", {
      ...timid, wide: -0.02, ...swings([3, 20, 2]), wears: { ...FACES.worried, "chest.flexion": 8, "neck.flexion": 6 },
      also: ([[1, "left"], [4, "right"]] as const).flatMap(([foot, side]): readonly IAutoMovieStagingStatement[] => {
        const [begins, sign] = [walkCase.landsAt(timid, foot), outOf(side)];
        const turned: playRows.IShown = { "neck.twist": 12 * sign, "head.twist": 18 * sign };
        return [
          playRows(`turns ${side}`, begins, [[0, LEVEL], [0.2, turned], [0.25, turned], [0.25, LEVEL]]),
          AutoMovieMotionAttention.eyes({ body: "a", id: `looks ${side} `, location: here(), from: at(STAGE_START.id, begins), toward: worldAt({ x: 1000 * sign, y: 1.6, z: 1000 }), arrives: 0.2, lasts: 0.25 }),
        ];
      }),
    }),
    // Low, with the open hands ready before the body.
    walkCase("sneak-crouched", {
      step: 0.41, seconds: 0.5, shared: 0.45, lifts: 0.086, balls: true, lowers: -0.133, bobs: 0, hands: () => ({ fingers: FINGERS.eased, at: low }),
      wears: { ...FACES.alert, "spine.flexion": 14, "neck.flexion": -6, "head.flexion": -6 }, also: [...heelsUp(), glances(walkCase.BEGIN + 0.5, 0.45, [26, -26])],
    }),
    // Sideways along a wall behind the back, the palms turned to it.
    walkCase("sneak-along-wall", {
      way: "left", step: 0.35, seconds: 0.42, steps: 6, shared: 0.45, balls: true, lowers: -0.063, bobs: 0,
      hands: () => ({ fingers: FINGERS.flat, at: { ...limbs.reach(0.534, -0.5, -0.086), fingers: { x: 0.5, y: -1, z: 0 }, palm: { x: 0, y: 0, z: -1 } } }),
      wears: { ...FACES.alert, "chest.flexion": -3 }, also: heelsUp(),
    }),
    // Backward, with the eyes on what stands ahead and the open hands between.
    walkCase("retreat", {
      ...retreat, way: "back", wide: 0.03, hands: () => ({ fingers: FINGERS.eased, at: { ...limbs.reach(0.345, 0.052, 0.5), fingers: { x: 0.1, y: 1, z: 0.2 }, palm: { x: 0, y: 0, z: 1 } } }),
      wears: { ...FACES.worried, "chest.flexion": 4 }, also: [AutoMovieMotionAttention.eyes({ body: "a", id: "watches", location: here(), from: at(STAGE_START.id, 0.3), toward: worldAt({ x: 0, y: 1.5, z: 3 }), arrives: 0.3, lasts: 5 * retreat.seconds })],
    }),
  ];
}

/** Walks with a will. */
function brisk(): readonly IStagedCase[] {
  return [
    walkCase("hurry", { step: 0.8, seconds: 0.47, ...swings([18, 55, 10]), wears: { ...FACES.strained, "spine.flexion": 5, "neck.flexion": 4 } }),
    walkCase("power-walk", { step: 0.83, seconds: 0.48, ...swings([25, 85, 10]), wears: { ...FACES.determined, "spine.flexion": 7 } }),
    // The chest out and the arms clear of the ribs.
    walkCase("swagger", { step: 0.81, seconds: 0.54, wide: 0.02, ...swings([20, 10, 5], { out: 0.466 }), wears: { ...FACES.smirk, "chest.flexion": -6, "head.flexion": -5 } }),
    walkCase("angry-march", { step: 0.78, seconds: 0.45, ...swings([20, 40, 12], { fingers: FINGERS.fist }), wears: { ...FACES.scowling, "spine.flexion": 8, "neck.flexion": 6 } }),
    // Erect, with straight arms and a still trunk.
    walkCase("parade-march", { step: 0.75, seconds: 0.5, ...swings([38, 4, 0], { fingers: FINGERS.flat }), trunk: null, wears: { ...FACES.stern, "chest.flexion": -3, "neck.flexion": -2 } }),
    // One foot before the other on a line. Each passes beside the other leg.
    walkCase("runway", { step: 0.8, seconds: 0.53, wide: -0.07, passes: 0.054, ...swings([16, 12, 5]), wears: { ...FACES.smirk, "chest.flexion": -4 } }),
    walkCase("joyful-bounce", {
      step: 0.76, seconds: 0.51, lifts: 0.129, lowers: -0.074, bobs: 0.058, ...swings([22, 20, 10]), wears: { ...FACES.smile, "chest.flexion": -4 },
      also: [promised("the hips go up between the landings", here(), at("walk/mid3"), { type: "distance", from: held(onPart("a"), at("walk/land2")), to: onPart("a"), along: AXES.up }, { least: limbs.leg(0.022) })],
    }),
  ];
}

/** Walks that cost an effort: the feet stay low and bear longer together. */
function weary(): readonly IStagedCase[] {
  const old = { wide: 0.03, ...swings([5, 25, 0]) };
  // The eyes look where the walk goes over a round back.
  const bent: playRows.IShown = { "chest.flexion": 18, "neck.flexion": -6, "head.flexion": -10 };
  const exhausted = { step: 0.41, seconds: 0.5 };
  const stumbles: number = walkCase.landsAt(exhausted, 3);
  return [
    walkCase("trudge", { step: 0.45, seconds: 0.55, shared: 0.45, lifts: 0.022, ...swings([4, 8, 0]), wears: { ...FACES.defeated, "chest.flexion": 14, "neck.flexion": 8, "head.flexion": 8 } }),
    walkCase("elderly", { ...old, step: 0.42, seconds: 0.51, shared: 0.48, lifts: 0.032, lowers: -0.064, wears: bent }),
    // The feet hardly leave the ground.
    walkCase("elderly-shuffle", { ...old, step: 0.35, seconds: 0.42, shared: 0.53, lifts: 0.016, lowers: -0.068, wears: { ...bent, ...FACES.worried } }),
    // Spent. The trunk pitches ahead once and is caught again.
    walkCase("exhausted", {
      ...exhausted, steps: 7, shared: 0.49, lifts: 0.022, lowers: -0.068, strays: [[0.02, 0.02], [-0.02, -0.03], [0.01, 0.03], [0.02, -0.02], [-0.01, 0.02]],
      ...swings([4, 8, 0]), wears: { ...FACES.panting, "chest.flexion": 20, "neck.flexion": 12, "head.flexion": 10 },
      also: [
        playRows("pitches", stumbles, [[0, { "spine.flexion": 0 }], [0.2, { "spine.flexion": 14 }], [0.15, { "spine.flexion": 14 }], [0.5, { "spine.flexion": 0 }]]),
        promised("the trunk pitches ahead", here(), at("pitches/key1"), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: onPart("a", "chest"), axisB: AXES.up }, { least: 25 }),
      ],
    }),
  ];
}

/** Walks off the line, or on a leg that hurts. */
function unsteady(): readonly IStagedCase[] {
  const drunk = { step: 0.49, seconds: 0.6, steps: 7 };
  const [begins, lasts] = [walkCase.BEGIN + 0.5, walkCase.landsAt(drunk, 7) - walkCase.BEGIN - 0.5];
  const limp = (injured: AutoMovieBodySide, where: string, step: number, seconds: number, wears: playRows.IShown): IStagedCase => {
    const walk = { step, seconds, first: injured };
    const stabbed: playRows.IShown = { mouthStretchLeft: 0.4, mouthStretchRight: 0.4, noseSneerLeft: 0.3, noseSneerRight: 0.3 };
    return walkCase(`limp-${where}-${injured}`, {
      ...walk, ...swings([10, 12, 4]), wears: { ...FACES.strained, ...wears },
      // The sound foot takes the shorter step, so the hurt leg bears over a shorter way.
      strays: [[0, 0], [0, -0.1], [0, 0], [0, -0.1], [0, 0]],
      also: [playRows("winces", walkCase.landsAt(walk, 3), [[0, FACELESS], [0.12, stabbed], [0.25, stabbed], [0.4, FACELESS]])],
    });
  };
  return [
    // The arms are out for balance, and the trunk sways.
    walkCase("intoxicated", {
      ...drunk, wide: 0.05, strays: [[0.08, 0.04], [0.14, -0.06], [0.05, 0.05], [-0.08, -0.04], [-0.13, 0.05], [-0.04, -0.03]], ...swings([9, 22, 4], { out: 0.569 }),
      wears: { ...FACES.bleary, "neck.flexion": 6, "head.flexion": 4 },
      also: [playRows("sways", begins, [
        [0, { "spine.abduction": 0, "head.abduction": 0 }],
        ...[7, -7, 7, -7].map((degrees, index): playRows.IRow => [index === 0 ? lasts / 8 : lasts / 4, { "spine.abduction": degrees, "head.abduction": (-5 / 7) * degrees }]),
        [lasts / 8, { "spine.abduction": 0, "head.abduction": 0 }],
      ])],
    }),
    ...SIDES.map((side) => limp(side, "ankle", 0.49, 0.6, {})),
    // The hurt knee stays straight.
    ...SIDES.map((side) => limp(side, "knee", 0.46, 0.57, { [`${side}LowerLeg.flexion`]: 3 })),
  ];
}

/** Arms that swing from a shoulder by so many degrees each way, about an elbow that is bent more ahead and less behind, and the trunk that turns with them. */
function swings([shoulder, elbow, more]: readonly [shoulder: number, elbow: number, more: number], { fingers = FINGERS.eased, out }: { readonly fingers?: fingerBends.IFingers; readonly out?: number } = {}): Required<Pick<walkCase.IStyle, "hands" | "trunk">> {
  return { hands: (ahead) => ({ fingers, at: armAt(ahead ? shoulder : -shoulder, ahead ? elbow + more : elbow - more, out) }), trunk: AutoMovieMotionWalk.TRUNK };
}

/** The head turns to the left and to the right, a half of it in the neck, and looks ahead again. */
function glances(begins: number, seconds: number, twists: readonly number[]): IAutoMovieStagingStatement {
  return playRows("glances", begins, [[0, LEVEL], ...twists.map((twist, index): playRows.IRow => [index === 0 ? seconds : 2 * seconds, { "neck.twist": twist / 2, "head.twist": twist / 2 }]), [seconds, LEVEL]]);
}

/** Neither heel comes down before the walk is over. */
function heelsUp(): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => promised(`the ${side} heel stays up`, here(), during(at("walk/land1"), at("walk/land4")), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${side}Heel`), along: AXES.up }, { least: limbs.leg(0.011) }));
}

const LEVEL: playRows.IShown = { "neck.twist": 0, "head.twist": 0 };
const FACELESS: playRows.IShown = { mouthStretchLeft: 0, mouthStretchRight: 0, noseSneerLeft: 0, noseSneerRight: 0 };

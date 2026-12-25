import type { AutoMovieBodySide, IAutoMovieDirections } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { ZERO } from "../statement/ZERO";
import { bounded } from "../statement/bounded";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import type { sized } from "../whole-body/sized";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";
import { steppingFoot } from "./steppingFoot";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBody = exerciseBody.IBody;
type IPose = IExerciseCourse.IPose;

/**
 * Exercises in which one leg carries most of the body. Position `low<n>` is the lowest one of
 * repetition `n`, counted from 1, `held<n>` the end of the rest there and `high<n>` the highest.
 *
 * All lengths, degrees and seconds are chosen. The ankle bends up by 13 degrees alone, so with a
 * flat foot the hips go back about as far as a thigh is long. Two repetitions are usual.
 */
export const ONE_LEG_EXERCISES = {
  reverseLunge: (p) => reverseLunge(p, 0.409),
  shallowReverseLunge: (p) => reverseLunge(p, 0.183),
  lateralLunge,
  walkingLunge: (p) => walkingLunge(p, 0.4, 0.3),
  // Nothing holds the body at the bottom or at the top.
  unbrokenWalkingLunge: (p) => walkingLunge(p, 0, 0),
  // A squat on one leg while the other one stays straight ahead, with the arms ahead too.
  pistolSquat: (p) => onOneLeg(
    p, { hips: p.legs({ x: 0.097 * p.out, z: -0.022 }), arms: [90, 0], feet: [p.footRaised(p.other, p.legs({ y: 0.172, z: 0.495 }))] },
    { hips: p.legs({ x: 0.097 * p.out, y: -0.538, z: -0.344 }), chest: p.legs({ x: 0.097 * p.out, z: -0.108 }), arms: [140, 0], feet: [p.footRaised(p.other, p.legs({ y: 0.452, z: 0.57 }))] },
  ),
  // The trunk tips ahead over one leg until it makes one level line with the other leg.
  singleLegDeadlift: (p) => onOneLeg(
    p, { hips: p.legs({ x: 0.097 * p.out }), arms: HANGING, feet: [p.footRaised(p.other, p.legs({ y: 0.054, z: -0.054 }))] },
    { hips: p.legs({ x: 0.097 * p.out, y: -0.043, z: -0.151 }), chest: p.legs({ x: 0.097 * p.out, z: 0.151 }), arms: [80, 0], feet: [p.footRaised(p.other, p.legs({ y: 0.785, z: -1.204 }))] },
  ),
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/** The other foot steps back, its knee goes down toward the ground, and the front foot drives the body up again. */
function reverseLunge(p: IBody, sinks: number): IExerciseCourse {
  const apart: sized.IShift = p.legs({ y: -0.129, z: -0.387 });
  const low: IPose = { hips: p.legs({ y: -sinks, z: -0.409 }), chest: p.legs({ z: -0.355 }), arms: [10, 5] };
  const sides: readonly AutoMovieBodySide[] = p.turns(2);
  return {
    positions: [
      ...sides.flatMap((side, index): readonly IExerciseCourse.IPosition[] => {
        const [n, x] = [index + 1, 0.075 * outOf(side)];
        const swing: IPose = { hips: p.legs({ x, y: -0.032, z: -0.054 }), arms: HANGING, feet: [p.footRaised(otherOf(side), p.legs({ y: 0.065, z: -STRIDE / 2 }))] };
        return [
          { name: `load${n}`, arrives: n === 1 ? LOAD : REST, hips: p.legs({ x }), arms: HANGING }, { ...swing, name: `out${n}`, arrives: STEP / 2 }, { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING },
          { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
          { ...swing, name: `back${n}`, arrives: STEP / 2 }, { name: `home${n}`, arrives: STEP / 2, hips: p.legs({ x }), arms: HANGING },
        ];
      }),
      RESTS,
    ],
    contacts: SIDES.flatMap((foot) => steppingFoot(p, foot, sides.flatMap((side, index) => {
      const n: number = index + 1;
      return foot === side ? [] : [{ leaves: `load${n}`, comes: `home${n}`, between: [p.footing(`${foot}ToePads`, p.legs({ z: -STRIDE }), { from: `apart${n}`, to: `high${n}`, sets: null })] }];
    }))),
    balanced: [...sides.flatMap((_, index) => [{ from: index === 0 ? "begin" : `home${index}`, to: `load${index + 1}` }, atRest(index + 1)]), { from: `home${sides.length}`, to: null }],
  };
}

/** One foot steps out to its side and bends there, while the other leg stays straight and rolls onto the inner edge of its foot. */
function lateralLunge(p: IBody): IExerciseCourse {
  const [out, wide] = [p.out, 0.645];
  const over: sized.IShift = p.legs({ x: -0.075 * out });
  const apart: sized.IShift = p.legs({ x: 0.323 * out, y: -0.086 });
  const low: IPose = { hips: p.legs({ x: 0.565 * out, y: -0.258, z: -0.29 }), chest: p.legs({ x: 0.565 * out, z: -0.118 }), arms: [80, 30] };
  const swing: IPose = { hips: p.legs({ y: -0.022 }), arms: HANGING, feet: [p.footRaised(p.side, p.legs({ x: (wide / 2) * out, y: 0.065 }))] };
  const times: readonly number[] = p.times(2);
  return {
    positions: [
      ...times.flatMap((n): readonly IExerciseCourse.IPosition[] => [
        { name: `load${n}`, arrives: n === 1 ? LOAD : REST, hips: over, arms: HANGING }, { ...swing, name: `out${n}`, arrives: STEP / 2 }, { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING },
        { ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
        { ...swing, name: `back${n}`, arrives: STEP / 2 }, { name: `home${n}`, arrives: STEP / 2, hips: over, arms: HANGING },
      ]),
      RESTS,
    ],
    contacts: [
      ...steppingFoot(p, p.side, times.map((n) => ({ leaves: `load${n}`, comes: `home${n}`, between: p.stands(p.side, `apart${n}`, `high${n}`, p.legs({ x: wide * out })) }))),
      ...steppingFoot(p, p.other, times.map((n) => ({
        leaves: `apart${n}`, comes: `high${n}`, lowers: `held${n}`, between: [{ ...p.footing(`${p.other}ToePads`, {}, { from: `apart${n}`, to: `high${n}`, sets: null }), hold: EDGE }],
      }))),
    ],
    balanced: [{ from: "begin", to: "load1" }, ...times.map(atRest), { from: `home${times.length}`, to: null }],
  };
}

/** Lunge ahead, bring the rear foot up beside the front one, and lunge with the other leg. */
function walkingLunge(p: IBody, rest: number, pause: number): IExerciseCourse {
  const times: readonly number[] = p.times(2);
  const worked = (n: number): AutoMovieBodySide => (n % 2 === 1 ? p.side : p.other);
  return {
    positions: [
      ...times.flatMap((n): readonly IExerciseCourse.IPosition[] => {
        const [lead, base] = [worked(n), (n - 1) * STRIDE];
        const out: number = outOf(lead);
        const apart: sized.IShift = p.legs({ y: -0.14, z: base + 0.462 });
        const low: IPose = { hips: p.legs({ y: -0.409, z: base + 0.516 }), chest: p.legs({ z: base + 0.57 }), arms: [10, 5] };
        return [
          ...(n > 1 && rest === 0 ? [] : [{ name: `load${n}`, arrives: n === 1 ? LOAD : rest, hips: p.legs({ x: -0.075 * out, z: base }), arms: HANGING }]),
          { name: `out${n}`, arrives: STEP / 2, hips: p.legs({ x: -0.065 * out, y: -0.032, z: base + 0.161 }), arms: HANGING, feet: [p.footRaised(lead, p.legs({ y: 0.065, z: base + STRIDE / 2 }))] },
          { name: `apart${n}`, arrives: STEP / 2, hips: apart, arms: HANGING }, { ...low, name: `low${n}`, arrives: DOWN }, ...(pause === 0 ? [] : [{ ...low, name: `held${n}`, arrives: pause }]),
          { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
          { name: `up${n}`, arrives: STEP / 2, hips: p.legs({ x: 0.065 * out, y: -0.032, z: base + 0.817 }), arms: HANGING, feet: [p.footRaised(otherOf(lead), p.legs({ y: 0.065, z: base + STRIDE / 2 }))] },
          { name: `home${n}`, arrives: STEP / 2, hips: p.legs({ x: 0.075 * out, z: base + STRIDE }), arms: HANGING },
        ];
      }),
      { ...RESTS, hips: p.legs({ z: times.length * STRIDE }) },
    ],
    contacts: SIDES.flatMap((foot) => {
      let [since, z] = ["begin", 0];
      return [
        ...times.flatMap((n): readonly IContact[] => {
          const leads: boolean = worked(n) === foot;
          const loaded: string = n > 1 && rest === 0 ? `home${n - 1}` : `load${n}`;
          const place: sized.IShift = p.legs({ z });
          const left: readonly IContact[] = leads ? p.stands(foot, since, loaded, place)
            // The heel comes up as the hips go ahead, and the ball bears on.
            : [p.footing(`${foot}Heel`, place, { from: since, to: `out${n}`, sets: null }), p.footing(`${foot}ToePads`, place, { from: since, to: `high${n}`, sets: null })];
          [since, z] = [leads ? `apart${n}` : `home${n}`, n * STRIDE];
          return left;
        }),
        ...p.stands(foot, since, null, p.legs({ z })),
      ];
    }),
    balanced: [{ from: "begin", to: "load1" }, ...(pause === 0 ? [] : times.map(atRest)), { from: `home${times.length}`, to: null }],
  };
}

/** Repetitions over one foot that never leaves its place. The other one goes up before them and comes down after them. */
function onOneLeg(p: IBody, high: IPose, low: IPose): IExerciseCourse {
  const over: IPose = { hips: p.legs({ x: 0.086 * p.out }), arms: HANGING };
  return {
    positions: [
      { ...over, name: "load", arrives: 0.4 }, { ...high, name: "ready", arrives: 0.5 },
      ...p.times(2).flatMap((n) => [{ ...low, name: `low${n}`, arrives: DOWN }, { ...low, name: `held${n}`, arrives: PAUSE }, { ...high, name: `high${n}`, arrives: UP }, { ...high, name: `rest${n}`, arrives: REST }]),
      { ...over, name: "home", arrives: 0.6 }, RESTS,
    ],
    contacts: [...p.stands(p.side, "begin", null), ...steppingFoot(p, p.other, [{ leaves: "load", comes: "home", between: [] }])],
    balanced: [{ from: "begin", to: null }],
  };
}

/** Both feet bear at the bottom of a repetition. */
function atRest(n: number): AutoMovieMotionPassage.ICourse.ISpan {
  return { from: `low${n}`, to: `held${n}` };
}

/** Seconds of the first shift of the weight, of a step, of the way down, at the bottom, of the way up and at the top. */
const LOAD: number = 0.35;
const STEP: number = 0.6;
const DOWN: number = 1.4;
const PAUSE: number = 0.3;
const UP: number = 1;
const REST: number = 0.4;
const RESTS: IExerciseCourse.IPosition = { name: "rest", arrives: 0.4, ...STANDS };

/** Legs of a step on which both knees of a lunge bend square. */
const STRIDE: number = 0.925;

/** The ball stays, and the foot rolls onto its edge. */
const EDGE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(10), turnY: bounded(15), turnZ: bounded(25) };

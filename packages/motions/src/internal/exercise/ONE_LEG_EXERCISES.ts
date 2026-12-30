import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
} from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { ZERO } from "../statement/ZERO";
import { bounded } from "../statement/bounded";
import { sum } from "../statement/sum";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { limbsBent } from "../whole-body/limbsBent";
import { otherOf } from "../whole-body/otherOf";
import type { sized } from "../whole-body/sized";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBody = exerciseBody.IBody;
type IPose = IExerciseCourse.IPose;

/**
 * Exercises in which one leg carries most of the body. Position `low<n>` is the lowest one of
 * repetition `n`, counted from 1, `held<n>` the end of the rest there and `high<n>` the highest.
 *
 * All lengths, degrees and seconds are chosen. The ankle bends up by 13 degrees alone, so with a
 * flat foot the hips go back about as far as a thigh is long.
 */
export const ONE_LEG_EXERCISES = {
  reverseLunge: (p) => reverseLunge(p, -0.409),
  shallowReverseLunge: (p) => reverseLunge(p, -0.183),
  lateralLunge,
  walkingLunge: (p) => walkingLunge(p, 0.4, 0.3),
  // Nothing holds the body at the bottom or at the top.
  unbrokenWalkingLunge: (p) => walkingLunge(p, 0, 0),
  // A squat on one leg while the other one stays straight ahead, with the arms ahead too.
  pistolSquat: (p) => onOneLeg(
    p, { ...over(p.side), arms: [90, 0], feet: [p.footRaised(p.other, p.legs({ y: 0.172, z: 0.495 }))] },
    { hips: p.risen(-0.538), leans: 45, arms: [140, 0], feet: [p.footRaised(p.other, p.legs({ y: 0.452, z: 0.57 }))] },
  ),
  // The trunk tips ahead over one leg until it makes one level line with the other leg.
  singleLegDeadlift: (p) => onOneLeg(
    p, { ...over(p.side), arms: HANGING, feet: [p.footRaised(p.other, p.legs({ y: 0.054, z: -0.054 }))] },
    { hips: null, leans: 80, arms: [80, 0], bends: limbsBent({ hip: 0, knee: 0 }, [p.other]) },
  ),
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/**
 * The other foot steps back, its knee goes down toward the ground, and the front foot drives the body up again.
 *
 * @param y Legs by which the hips are up at the bottom, negative below the stand.
 */
function reverseLunge(p: IBody, y: number): IExerciseCourse {
  const apart: sized.IShift = p.legs({ y: -0.129, z: -0.387 });
  const low: IPose = {
    hips: p.legs({ y, z: -0.409 }),
    chest: p.legs({ z: -0.355 }),
    arms: [10, 5],
  };
  return {
    ...STANDING,
    rests: p.feet(),
    set: p.set(p.turns, (side) => {
      const rear: AutoMovieBodySide = otherOf(side);
      return {
        positions: stepped(
          { ...over(side), arms: HANGING },
          {
            ...over(side),
            arms: HANGING,
            feet: [p.footRaised(rear, p.legs({ y: 0.065, z: strides(-0.5) }))],
          },
          { hips: apart, arms: HANGING },
          low,
        ),
        lifts: FOOT_PARTS.map((part) => ({
          part: `${rear}${part}`,
          leaves: "load",
          comes: "home",
        })),
        contacts: [
          p.footing(`${rear}ToePads`, p.legs({ z: strides(-1) }), {
            from: "apart",
            to: "high",
            sets: null,
          }),
        ],
        balanced: BOTH_FEET,
      };
    }),
  };
}

/** One foot steps out to its side and bends there, while the other leg stays straight and rolls onto the inner edge of its foot. */
function lateralLunge(p: IBody): IExerciseCourse {
  const apart: sized.IShift = p.legs({ x: p.aside(p.side, 0.323), y: -0.086 });
  const low: IPose = {
    hips: p.legs({ x: p.aside(p.side, 0.565), y: -0.258, z: -0.29 }),
    chest: p.legs({ x: p.aside(p.side, 0.565), z: -0.118 }),
    arms: [80, 30],
  };
  const swing: IPose = {
    ...over(p.other),
    arms: HANGING,
    feet: [
      p.footRaised(p.side, p.legs({ x: p.aside(p.side, 0.3225), y: 0.065 })),
    ],
  };
  return {
    ...STANDING,
    rests: p.feet(),
    set: p.set(p.same, () => ({
      positions: stepped(
        { ...over(p.other), arms: HANGING },
        swing,
        { hips: apart, arms: HANGING },
        low,
      ),
      lifts: [
        ...FOOT_PARTS.map((part) => ({ part: `${p.side}${part}`, leaves: "load", comes: "home" })),
        { part: `${p.other}Heel`, leaves: "apart", comes: "high", sets: "held" },
        { part: `${p.other}ToePads`, leaves: "apart", comes: "high" },
      ],
      contacts: [
        ...p.stands(p.side, "apart", "high", p.legs({ x: p.aside(p.side, 0.645) })),
        {
          ...p.footing(`${p.other}ToePads`, {}, { from: "apart", to: "high", sets: null }),
          hold: EDGE,
        },
      ],
      balanced: BOTH_FEET,
    })),
  };
}

/** Lunge ahead, bring the rear foot up beside the front one, and lunge with the other leg. */
function walkingLunge(p: IBody, rest: number, pause: number): IExerciseCourse {
  const times: readonly number[] = p.times();
  // Use the same ordered pair for the postures and each foot's contact spans.
  const sequence = times.flatMap(() => p.pairs).slice(0, times.length);
  const worked = (n: number): AutoMovieBodySide => sequence[n - 1]!;
  // Each repetition has a place of its own, so all of them are the way.
  return { goes: {
    positions: [
      ...times.flatMap((n, done): readonly IExerciseCourse.IPosition[] => {
        const lead: AutoMovieBodySide = worked(n);
        const apart: sized.IShift = p.legs({ y: -0.14, z: strides(done, 0.462) });
        const low: IPose = { hips: p.legs({ y: -0.409, z: strides(done, 0.516) }), chest: p.legs({ z: strides(done, 0.57) }), arms: [10, 5] };
        /** A foot in the air over the middle of the stride. */
        const swung = (foot: AutoMovieBodySide) => [p.footRaised(foot, p.legs({ y: 0.065, z: sum({ value: STRIDE, factor: done }, { value: STRIDE, factor: 0.5 }) }))];
        return [
          ...(n > 1 && rest === 0 ? [] : [{ name: `load${n}`, arrives: n === 1 ? LOAD : rest, ...over(otherOf(lead)), arms: HANGING }]),
          { name: `out${n}`, arrives: SWING, ...over(otherOf(lead), "ToePads"), arms: HANGING, feet: swung(lead) },
          { name: `apart${n}`, arrives: SWING, hips: apart, arms: HANGING }, { ...low, name: `low${n}`, arrives: DOWN }, ...(pause === 0 ? [] : [{ ...low, name: `held${n}`, arrives: pause }]),
          { name: `high${n}`, arrives: UP, hips: apart, arms: HANGING },
          { name: `up${n}`, arrives: SWING, ...over(lead), arms: HANGING, feet: swung(otherOf(lead)) },
          {
            name: `home${n}`, arrives: SWING, ...over(lead), arms: HANGING,
            // With no pause the returning sole passes through home on its way into the next stride.
            ...(rest === 0 && n < times.length
              ? { feet: [p.footRaised(otherOf(lead), p.legs({ x: 0, y: 0, z: strides(n) }))] }
              : {}),
          },
        ];
      }),
      { ...RESTS, hips: p.legs({ z: strides(times.length) }) },
    ],
    contacts: SIDES.flatMap((foot) => {
      const landing = (n: number): string => n === 0 ? "begin" : worked(n) === foot ? `apart${n}` : `home${n}`;
      return [
        ...times.flatMap((n, done): readonly IContact[] => {
          const leads: boolean = worked(n) === foot;
          const since = landing(done);
          if (leads && n > 1 && rest === 0) return [];
          const place: sized.IShift = p.legs({ z: strides(done) });
          return leads ? p.stands(foot, since, `load${n}`, place)
            // The heel comes up as the hips go ahead, and the ball bears on.
            : [p.footing(`${foot}Heel`, place, { from: since, to: `out${n}`, sets: null }), p.footing(`${foot}ToePads`, place, { from: since, to: `high${n}`, sets: null })];
        }),
        ...p.stands(foot, landing(times.length), null, p.legs({ z: strides(times.length) })),
      ];
    }),
    balanced: [{ from: "begin", to: "load1" }, ...(pause === 0 ? [] : times.map((
      n,
    ) => ({ from: `low${n}`, to: `held${n}` }))), { from: `home${times.length}`, to: null }],
  } };
}

/** Repetitions over one foot that never leaves its place. The other one goes up before them and comes down after them. */
function onOneLeg(p: IBody, high: IPose, low: IPose): IExerciseCourse {
  const stands: IPose = { ...over(p.side), arms: HANGING };
  return {
    goes: {
      positions: [
        { ...stands, name: "load", arrives: 0.4 },
        { ...high, name: "ready", arrives: 0.5 },
      ],
      contacts: [
        ...p.stands(p.side, "begin", null),
        ...p.stands(p.other, "begin", "load"),
      ],
      balanced: [{ from: "begin", to: null }],
    },
    set: p.set(p.same, () => ({
      positions: [
        { ...low, name: "low", arrives: DOWN },
        { ...low, name: "held", arrives: PAUSE },
        { ...high, name: "high", arrives: UP },
        { ...high, name: "rest", arrives: REST },
      ],
    })),
    closes: {
      positions: [{ ...stands, name: "home", arrives: 0.6 }, RESTS],
      contacts: p.stands(p.other, "home", null),
    },
  };
}

/** The weight over the foot that stays, a step of the other one, down and up between both feet, and the step back. */
function stepped(
  over: IPose,
  swing: IPose,
  apart: IPose,
  low: IPose,
): readonly IExerciseCourse.IRepeated[] {
  return [
    { ...over, name: "load", arrives: REST },
    { ...swing, name: "out", arrives: SWING },
    { ...apart, name: "apart", arrives: SWING },
    { ...low, name: "low", arrives: DOWN },
    { ...low, name: "held", arrives: PAUSE },
    { ...apart, name: "high", arrives: UP },
    { ...swing, name: "back", arrives: SWING },
    { ...over, name: "home", arrives: SWING },
  ];
}

/** The hips over the foot that bears alone, or over its toes as its heel comes up. */
function over(
  foot: AutoMovieBodySide,
  part: "Sole" | "ToePads" = "Sole",
): Pick<IPose, "hips" | "bears"> {
  return { hips: null, bears: { [`${foot}${part}`]: 1 } };
}

/** Legs ahead after so many strides, and some more. */
function strides(count: number, more: number = 0): sized.IShare {
  return sum({ value: STRIDE, factor: count }, more);
}

/** Seconds of the first shift of the weight, of each half of a step, of the way down, at the bottom, of the way up, and at the top with the shift of the weight there. */
const LOAD: number = 0.35;
const SWING: number = 0.3;
const DOWN: number = 1.4;
const PAUSE: number = 0.3;
const UP: number = 1;
const REST: number = 0.4;
const RESTS: IExerciseCourse.IPosition = {
  name: "rest",
  arrives: 0.4,
  ...STANDS,
};

/** Repetitions that begin and end on both feet. */
const STANDING: Pick<IExerciseCourse, "goes" | "closes"> = {
  goes: { positions: [], balanced: [{ from: "begin", to: "still" }] },
  closes: { positions: [RESTS], balanced: [{ from: "begin", to: null }] },
};

/** Both feet bear until one leaves, and at the bottom of a repetition. */
const BOTH_FEET: NonNullable<IExerciseCourse.IRepetition["balanced"]> = [
  { from: "begin", to: "load" },
  { from: "low", to: "held" },
];

/** Legs of a step on which both knees of a lunge bend square. */
const STRIDE: number = 0.925;

/** The ball stays, and the foot rolls onto its edge. */
const EDGE: IAutoMovieDirections = {
  x: ZERO,
  y: ZERO,
  z: ZERO,
  turnX: bounded(10),
  turnY: bounded(15),
  turnZ: bounded(25),
};

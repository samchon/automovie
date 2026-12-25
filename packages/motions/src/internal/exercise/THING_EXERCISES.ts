import type { AutoMovieBodySide, IAutoMovieDirections } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { OPEN_TURNS } from "../statement/OPEN_TURNS";
import { ZERO } from "../statement/ZERO";
import { at } from "../statement/at";
import { bounded } from "../statement/bounded";
import { shifted } from "../statement/shifted";
import { FINGERS } from "../whole-body/FINGERS";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import type { sized } from "../whole-body/sized";
import { tilted } from "../whole-body/tilted";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";
import { pushUp } from "./pushUp";
import { steppingFoot } from "./steppingFoot";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBody = exerciseBody.IBody;
type IPose = IExerciseCourse.IPose;

/**
 * Exercises on a wall, a bench or a box. Two repetitions are usual.
 *
 * All lengths, degrees and seconds are chosen, for a bench and a box about as high as a knee and a
 * ledge as high as the hips for the raised hands. What bears the body holds it on the thing as it is.
 */
export const THING_EXERCISES = {
  wallSit, bulgarianSplitSquat, stepUp,
  // The hands are on something as high as the hips.
  inclinePushUp: (p) => pushUp(p, {
    folds: { hips: p.legs({ y: -0.129, z: 0 }), chest: p.legs({ z: 0.269 }) }, back: p.leg(-0.342), passes: { hips: p.legs({ y: -0.194, z: 0.269 }), chest: p.legs({ z: 0.538 }) }, palms: (side, span) => p.floor.palm(side, p.legs({ x: 0.235, z: 0 }), span, p.on.site),
    pose: { hips: p.legs({ y: -0.269, z: 0.409 }), chest: p.legs({ z: 0.645 }), arms: HANGING, hands: { left: {}, right: {} }, feet: [p.floor.chestUp(p.leg(0.957))] },
  }, { hips: p.legs({ y: -0.43, z: 0.538 }), chest: p.legs({ z: 0.828 }) }, 0.731),
  // The feet are on it.
  declinePushUp: (p) => pushUp(p, {
    lift: p.on.height + CLEARS, passes: { hips: p.legs({ y: -0.43, z: -0.022 }), chest: p.legs({ z: 0.301 }) }, toes: (side, span) => ({ a: shifted(p.on.site, p.legs({ x: 0.096 * outOf(side) })), b: p.part(`${side}ToePads`), hold: PLACED, ...span }),
    pose: { hips: p.legs({ y: -0.376, z: -0.011 }), chest: p.legs({ z: 0.323 }), arms: HANGING, hands: { left: {}, right: {} }, feet: [p.floor.chestUp(p.leg(0.624))] },
  }, { hips: p.legs({ y: -0.548, z: -0.022 }), chest: p.legs({ z: 0.306 }) }, 0.398),
  benchDip: (p) => benchDip(p, { y: -0.706, z: -0.096 }, -0.118),
  shallowBenchDip: (p) => benchDip(p, { y: -0.524, z: -0.096 }, -0.14),
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/** The back comes to a wall as the thighs come level, and stays on it for two seconds, once: `seated`, `release` and `stood`. */
function wallSit(p: IBody): IExerciseCourse {
  const low: IPose = { hips: p.legs({ y: -0.462, z: -0.462 }), chest: p.legs({ z: -0.462 }), arms: [15, 20] };
  const kept = { type: "kept", at: at("goes/seated") } as const;
  return {
    positions: [{ ...low, name: "seated", arrives: 1.2 }, { ...low, name: "release", arrives: 2 }, { hips: p.legs({ y: -0.215, z: -0.269 }), chest: p.legs({ z: -0.054 }), arms: [40, 10], name: "leaves", arrives: 0.6 }, { ...STANDS, name: "stood", arrives: 0.6 }],
    contacts: [
      ...p.planted(),
      // The wall faces ahead, as the back does behind the person.
      ...["lowerBack", "upperBack"].map((part): IContact => ({ a: p.on.site, b: p.part(part), hold: { ...tilted(30), x: kept, y: ZERO, z: kept }, from: "seated", to: "release", sets: "still" })),
    ],
    balanced: [{ from: "begin", to: "still" }, { from: "stood", to: null }],
  };
}

/** The rear foot lies with its upper side on a bench behind, and the leg that works lowers and lifts the body: `low<n>`, `held<n>`, `high<n>` and `rest<n>`. */
function bulgarianSplitSquat(p: IBody): IExerciseCourse {
  const over: sized.IShift = p.legs({ x: 0.075 * p.out, z: -0.054 });
  const lifted: IPose = { hips: over, arms: HANGING, feet: [p.footRaised(p.other, { y: p.on.height + CLEARS, z: p.leg(-0.591) })] };
  const high: IPose = { hips: p.legs({ x: 0.022 * p.out, y: -0.043, z: -0.215 }), arms: HANGING };
  const low: IPose = { hips: p.legs({ x: 0.022 * p.out, y: -0.409, z: -0.409 }), chest: p.legs({ z: -0.28 }), arms: [25, 5] };
  const times: readonly number[] = p.times(2);
  const last: string = `rest${times.length}`;
  return {
    positions: [
      { name: "load", arrives: 0.4, hips: over, arms: HANGING }, { ...lifted, name: "lifts", arrives: 0.4 }, { ...high, name: "on", arrives: 0.4 },
      ...times.flatMap((n) => [{ ...low, name: `low${n}`, arrives: 1.4 }, { ...low, name: `held${n}`, arrives: 0.3 }, { ...high, name: `high${n}`, arrives: 1 }, { ...high, name: `rest${n}`, arrives: 0.4 }]),
      { ...lifted, name: "off", arrives: 0.4 }, { name: "home", arrives: 0.4, hips: over, arms: HANGING }, { ...STANDS, name: "rest", arrives: 0.4 },
    ],
    contacts: [...p.stands(p.side, "begin", null), ...steppingFoot(p, p.other, [{ leaves: "load", comes: "home", between: [{ a: p.on.site, b: p.part(`${p.other}FootTop`), hold: ALONG, from: "on", to: last, sets: null }] }])],
    balanced: [{ from: "begin", to: "load" }, { from: "on", to: last }, { from: "home", to: null }],
  };
}

/** The foot that works goes on a box and lifts the body there, and the other foot goes down first: `on<n>`, `follows<n>`, `high<n>`, `down<n>` and `home<n>`. */
function stepUp(p: IBody): IExerciseCourse {
  const { height, ahead, site } = p.on;
  const landed: sized.IShift = p.legs({ y: -0.043, z: 0.192 });
  const over = { y: height, z: ahead } as const;
  const sides: readonly AutoMovieBodySide[] = p.turns(2);
  const clears = (foot: AutoMovieBodySide, share: number): NonNullable<IPose["feet"]> => [p.footRaised(foot, { y: height + 0.1, z: share * ahead })];
  const onBox = (foot: AutoMovieBodySide, from: string, to: string): IContact => ({ a: shifted(site, p.legs({ x: 0.096 * outOf(foot) })), b: p.part(`${foot}Sole`), from, to, sets: null });
  /** One foot where it stood at the begin, whose heel and toes come and go at moments of their own. A heel that comes later than its toes goes down over them. */
  const stood = (foot: AutoMovieBodySide, heel: string, toes: string, heelTo: string | null, toesTo: string | null): readonly IContact[] =>
    [p.footing(`${foot}Heel`, {}, { from: heel, to: heelTo, sets: heel === toes ? null : toes }), p.footing(`${foot}ToePads`, {}, { from: toes, to: toesTo, sets: null })];
  return {
    positions: [
      ...sides.flatMap((lead, index): readonly IExerciseCourse.IPosition[] => {
        const [n, out, trail] = [index + 1, outOf(lead), otherOf(lead)];
        return [
          { name: `load${n}`, arrives: n === 1 ? 0.35 : 0.3, hips: p.legs({ x: -0.075 * out }), arms: HANGING }, { name: `lift${n}`, arrives: 0.3, hips: p.legs({ x: -0.064 * out, z: 0.053 }), arms: HANGING, feet: clears(lead, 0.47) },
          { name: `on${n}`, arrives: 0.3, hips: landed, arms: HANGING }, { name: `drives${n}`, arrives: 0.3, over, hips: p.legs({ x: 0.043 * out, y: -0.31, z: -0.107 }), arms: HANGING },
          { name: `follows${n}`, arrives: 0.35, over, hips: p.legs({ x: 0.064 * out, y: -0.139, z: -0.011 }), arms: HANGING, feet: clears(trail, 0.65) }, { name: `high${n}`, arrives: 0.35, over, ...STANDS },
          { name: `turns${n}`, arrives: 0.4, over, hips: p.legs({ x: 0.075 * out }), arms: HANGING }, { name: `lowers${n}`, arrives: 0.56, over, hips: p.legs({ x: 0.064 * out, y: -0.118, z: -0.075 }), arms: HANGING, feet: clears(trail, 0.51) },
          { name: `down${n}`, arrives: 0.84, hips: landed, arms: HANGING }, { name: `leaves${n}`, arrives: 0.3, hips: p.legs({ x: -0.053 * out, z: 0.064 }), arms: HANGING, feet: clears(lead, 0.47) }, { name: `home${n}`, arrives: 0.3, ...STANDS },
        ];
      }),
      { ...STANDS, name: "rest", arrives: 0.4 },
    ],
    contacts: SIDES.flatMap((foot) => {
      let [heel, toes] = ["begin", "begin"];
      return [
        ...sides.flatMap((lead, index): readonly IContact[] => {
          const n: number = index + 1;
          const left: readonly IContact[] = lead === foot ? [...stood(foot, heel, toes, `load${n}`, `load${n}`), onBox(foot, `on${n}`, `down${n}`)] : [...stood(foot, heel, toes, `lift${n}`, `drives${n}`), onBox(foot, `high${n}`, `turns${n}`)];
          // The toes reach the ground first behind the body.
          [heel, toes] = lead === foot ? [`home${n}`, `home${n}`] : [`leaves${n}`, `down${n}`];
          return left;
        }),
        ...stood(foot, heel, toes, null, null),
      ];
    }),
    balanced: [{ from: "begin", to: "load1" }, ...sides.map((_, index) => ({ from: `high${index + 1}`, to: `turns${index + 1}` })), { from: `home${sides.length}`, to: null }],
  };
}

/** Both palms on the edge of a bench behind the body and both heels far ahead, the elbows lower the hips in front of the bench: `bottom<n>`, `held<n>`, `top<n>` and `rest<n>`. */
function benchDip(p: IBody, low: sized.IPlace, chest: number): IExerciseCourse {
  const flat = { fingers: FINGERS.flat } as const;
  const top: IPose = { hips: p.legs({ y: -0.473, z: -0.108 }), chest: p.legs({ z: -0.183 }), arms: HANGING, hands: { left: flat, right: flat } };
  const bottom: IPose = { ...top, hips: p.legs(low), chest: p.legs({ z: chest }) };
  const stands: IPose = { ...top, hips: p.legs({ y: -0.43, z: -0.086 }), chest: p.legs({ z: -0.151 }) };
  const step = (side: AutoMovieBodySide): IPose => ({ ...stands, feet: [p.footRaised(side, p.legs({ y: 0.065, z: HEELS / 2 }))] });
  return {
    positions: [
      { ...stands, name: "props", arrives: 0.9 }, { ...step(p.side), name: "firstOut", arrives: 0.3 }, { ...stands, name: "firstAhead", arrives: 0.3 }, { ...step(p.other), name: "secondOut", arrives: 0.3 }, { ...top, name: "ready", arrives: 0.4 },
      ...p.times(2).flatMap((n) => [{ ...bottom, name: `bottom${n}`, arrives: 1.4 }, { ...bottom, name: `held${n}`, arrives: 0.3 }, { ...top, name: `top${n}`, arrives: 1 }, { ...top, name: `rest${n}`, arrives: 0.5 }]),
    ],
    contacts: SIDES.flatMap((side) => {
      const [leaves, comes] = side === p.side ? ["props", "firstAhead"] : ["firstAhead", "ready"];
      return [...p.stands(side, "begin", leaves), p.footing(`${side}Heel`, p.legs({ z: HEELS }), { from: comes, to: null, sets: null }), p.floor.palm(side, p.legs({ x: 0.269, z: 0.108 }), { from: "props", to: null, sets: "still" }, p.on.site)];
    }),
    balanced: [{ from: "begin", to: "props" }],
  };
}

/** Metres by which a sole passes over the edge of a thing. */
const CLEARS: number = 0.12;

/** Legs ahead to the heels of a bench dip. */
const HEELS: number = 0.667;

/** The ball of the foot stays, however the foot stands over it. */
const PLACED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, ...OPEN_TURNS };

/** The same anywhere along a bench that lies across. */
const ALONG: IAutoMovieDirections = { ...PLACED, x: bounded(0.3) };

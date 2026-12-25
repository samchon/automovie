import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../whole-body/FINGERS";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { HANGING } from "../whole-body/HANGING";
import { HEADINGS } from "../whole-body/HEADINGS";
import { SIDES } from "../whole-body/SIDES";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import type { sized } from "../whole-body/sized";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBody = exerciseBody.IBody;
type IPose = IExerciseCourse.IPose;

/**
 * Exercises without a weight in which the legs step, jump or lower the body, and quiet stands.
 *
 * All lengths, degrees and seconds are chosen. Three repetitions are usual, and two of a skip.
 */
export const LEG_EXERCISES = {
  quarterSquat: (p) => squat(p, { y: -0.108, z: -0.108 }, -0.022),
  halfSquat: (p) => squat(p, { y: -0.247, z: -0.215 }, -0.054),
  squat: (p) => squat(p, { y: -0.505, z: -0.333 }, -0.129),
  lunge: (p) => lunge(p, false),
  twistedLunge: (p) => lunge(p, true),
  splitSquat,
  highKnees: (p) => marching(p, { y: 0.538, z: 0.387 }),
  buttKicks: (p) => marching(p, { y: 0.667, z: -0.355 }),
  skip,
  jumpingJack,
  mountainPose: (p) => tall(p, 1.5, { ...STANDS, hands: p.both({ ...p.reach(0.414, -0.638, 0.034), fingers: HEADINGS.down, palm: HEADINGS.ahead }, FINGERS.flat) }),
  quietStand: (p) => tall(p, 0.5, STANDS),
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/** Both feet stay, the hips go down and back, and level arms go ahead against them: `bottom<n>`, `held<n>` and `top<n>`. */
function squat(p: IBody, hips: sized.IPlace, chest: number): IExerciseCourse {
  const low: IPose = { hips: p.legs(hips), chest: p.legs({ z: chest }), arms: [90, 3] };
  const times: readonly number[] = p.times(3);
  return {
    positions: [
      { ...STANDS, name: "ready", arrives: 0.4 },
      ...times.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: 1.5 }, { ...low, name: `held${n}`, arrives: 0.2 }, { ...STANDS, name: `top${n}`, arrives: 1.2 }, ...(n === times.length ? [] : [{ ...STANDS, name: `rest${n}`, arrives: 0.3 }])]),
    ],
    contacts: p.planted(), balanced: [{ from: "begin", to: null }],
  };
}

/** One foot steps far ahead, both knees bend, and the front leg pushes the body back up to the stand. */
function lunge(p: IBody, twists: boolean): IExerciseCourse {
  const sides: readonly AutoMovieBodySide[] = p.turns(3);
  return {
    positions: [
      ...sides.flatMap((side, index): readonly IExerciseCourse.IPosition[] => {
        const [n, o] = [index + 1, outOf(side)];
        const over = p.legs({ x: -0.075 * o, y: -0.011 });
        const swing: IPose = { hips: p.legs({ x: -0.075 * o, y: -0.032, z: 0.054 }), arms: HANGING, feet: [p.footRaised(side, p.legs({ y: 0.065, z: STRIDE / 2 }))] };
        const low: IPose = { ...deep(p), ...(twists ? { arms: [70, 10] as const, feet: [p.twisted(40 * o, 8)] } : {}) };
        return [
          { hips: over, arms: HANGING, name: `load${n}`, arrives: n === 1 ? 0.35 : 0.3 }, { ...swing, name: `out${n}`, arrives: 0.3 }, { hips: p.legs({ y: -0.14, z: 0.344 }), arms: HANGING, name: `down${n}`, arrives: 0.3 },
          { ...low, name: `bottom${n}`, arrives: 0.9 }, { ...low, name: `held${n}`, arrives: 0.2 }, { hips: p.legs({ y: -0.14, z: 0.323 }), arms: HANGING, name: `pushed${n}`, arrives: 0.6 }, { ...swing, name: `in${n}`, arrives: 0.3 }, { hips: over, arms: HANGING, name: `top${n}`, arrives: 0.3 },
        ];
      }),
      { ...STANDS, name: "stood", arrives: 0.4 },
    ],
    contacts: SIDES.flatMap((foot): readonly IContact[] => {
      const parts: IContact[] = [];
      let [heel, toes] = ["begin", "begin"];
      const ends = (part: string, from: string, to: string | null): IContact => p.footing(`${foot}${part}`, {}, { from, to, sets: null });
      sides.forEach((side, index) => {
        const n: number = index + 1;
        if (foot === side) {
          parts.push(ends("Heel", heel, `load${n}`), ends("ToePads", toes, `load${n}`), ...p.stands(foot, `down${n}`, `pushed${n}`, p.legs({ z: STRIDE })));
          [heel, toes] = [`top${n}`, `top${n}`];
        } else {
          // The rear foot stays on its ball while its heel is up.
          parts.push(ends("Heel", heel, `out${n}`));
          heel = `in${n}`;
        }
      });
      return [...parts, ends("Heel", heel, null), ends("ToePads", toes, null)];
    }),
    balanced: [...sides.flatMap((_, index) => [{ from: index === 0 ? "begin" : `top${index}`, to: `load${index + 1}` }, { from: `down${index + 1}`, to: `pushed${index + 1}` }]), { from: `top${sides.length}`, to: null }],
  };
}

/** One step ahead, and then the hips go down and up between feet that stay. */
function splitSquat(p: IBody): IExerciseCourse {
  const over = p.legs({ x: -0.075 * p.out, y: -0.011 });
  const high: IPose = { hips: p.legs({ y: -0.14, z: 0.366 }), arms: HANGING };
  const swing: IPose = { hips: p.legs({ x: -0.075 * p.out, y: -0.011, z: 0.054 }), arms: HANGING, feet: [p.footRaised(p.side, p.legs({ y: 0.065, z: STRIDE / 2 }))] };
  const times: readonly number[] = p.times(3);
  const ends: string = `rest${times.length}`;
  return {
    positions: [
      { hips: over, arms: HANGING, name: "load", arrives: 0.35 }, { ...swing, name: "out", arrives: 0.3 }, { ...high, name: "apart", arrives: 0.3 },
      ...times.flatMap((n) => [{ ...deep(p), name: `bottom${n}`, arrives: 1.5 }, { ...deep(p), name: `held${n}`, arrives: 0.2 }, { ...high, name: `top${n}`, arrives: 1.2 }, { ...high, name: `rest${n}`, arrives: 0.3 }]),
      { ...swing, name: "in", arrives: 0.3 }, { hips: over, arms: HANGING, name: "home", arrives: 0.3 }, { ...STANDS, name: "stood", arrives: 0.4 },
    ],
    contacts: [
      ...p.stands(p.side, "begin", "load"), ...p.stands(p.side, "apart", ends, p.legs({ z: STRIDE })), ...p.stands(p.side, "home", null),
      p.footing(`${p.other}Heel`, {}, { from: "begin", to: "out", sets: null }), p.footing(`${p.other}Heel`, {}, { from: "in", to: null, sets: null }), p.footing(`${p.other}ToePads`, {}, { from: "begin", to: null, sets: null }),
    ],
    balanced: [{ from: "begin", to: "load" }, { from: "apart", to: ends }, { from: "home", to: null }],
  };
}

/** The legs come up in turn, and the arm of the other side goes ahead with each: `top<n>` and `bottom<n>`. */
function marching(p: IBody, foot: sized.IPlace): IExerciseCourse {
  const times: readonly number[] = p.times(3);
  const last: number = times.length;
  const raised = (n: number): AutoMovieBodySide => (n % 2 === 1 ? p.side : p.other);
  const over = (n: number): sized.IShift => p.legs({ x: -0.065 * outOf(raised(n)), y: -0.011 });
  return {
    positions: [
      { hips: over(1), arms: HANGING, name: "load", arrives: 0.4 },
      ...times.flatMap((n): readonly IExerciseCourse.IPosition[] => {
        const leg: AutoMovieBodySide = raised(n);
        return [
          { hips: over(n), arms: HANGING, feet: [p.floor.raised(`${leg}Foot`, p.legs(foot))], hands: { [otherOf(leg)]: { at: p.armAt(35, 85) }, [leg]: { at: p.armAt(-25, 75) } }, name: `top${n}`, arrives: 0.35 },
          { hips: n === last ? {} : p.legs({ y: -0.011 }), arms: [0, 60], name: `bottom${n}`, arrives: 0.35 }, ...(n === last ? [] : [{ hips: over(n + 1), arms: [0, 60] as const, name: `rest${n}`, arrives: 0.1 }]),
        ];
      }),
      { ...STANDS, name: "stood", arrives: 0.5 },
    ],
    contacts: SIDES.flatMap((leg): readonly IContact[] => {
      const own: readonly number[] = times.filter((n) => raised(n) === leg);
      const since = (index: number): string => (index === 0 ? "begin" : `bottom${own[index - 1]}`);
      return [...own.flatMap((n, index) => p.stands(leg, since(index), n === 1 ? "load" : `rest${n - 1}`)), ...p.stands(leg, since(own.length), null)];
    }),
    balanced: [{ from: "begin", to: "load" }, { from: `bottom${last}`, to: null }],
  };
}

/**
 * One knee after the other drives up while the other leg hops, and the arms go against the legs:
 * `loaded<n>`, `takeoff<n>`, `apex<n>`, `landed<n>`, `absorbed<n>` and `down<n>`.
 */
function skip(p: IBody): IExerciseCourse {
  const times: readonly number[] = p.times(2);
  const last: number = times.length;
  const raised = (n: number): AutoMovieBodySide => (n % 2 === 1 ? p.side : p.other);
  return {
    positions: times.flatMap((n): readonly IExerciseCourse.IPosition[] => {
      const side: AutoMovieBodySide = raised(n);
      const x: number = -0.075 * outOf(side);
      const knee = (rise: number): IPose["feet"] => [p.floor.raised(`${side}LowerLeg`, p.legs({ y: 0.925 + rise, z: 0.449 })), p.floor.raised(`${side}Foot`, p.legs({ y: 0.47 + rise, z: 0.374 }))];
      const arms: Pick<IPose, "arms" | "hands"> = { arms: HANGING, hands: { [side]: { fingers: FINGERS.eased, at: p.armAt(-20, 90) }, [otherOf(side)]: { fingers: FINGERS.eased, at: p.armAt(45, 90) } } };
      return [
        { hips: p.legs({ x, y: -0.064 }), ...arms, feet: knee(-0.064), name: `loaded${n}`, arrives: 0.25 }, { hips: p.legs({ x, y: 0.043 }), ...arms, feet: knee(0.043), name: `takeoff${n}`, arrives: 0.13 },
        { hips: null, ...arms, feet: knee(0.043 + APEX), name: `apex${n}`, arrives: 0.095 }, { hips: null, ...arms, feet: knee(0.043), name: `landed${n}`, arrives: 0.095 },
        { hips: p.legs({ x, y: -0.053 }), ...arms, feet: knee(-0.053), sets: `landed${n}`, name: `absorbed${n}`, arrives: 0.13 }, { ...STANDS, hands: p.both(p.armAt(10, 60)), name: `down${n}`, arrives: 0.2 },
      ];
    }),
    contacts: SIDES.flatMap((foot): readonly IContact[] => {
      const since = (n: number): string => (n === 1 ? "begin" : `down${n - 1}`);
      return times.flatMap((n) => {
        const to: string | null = n === last ? null : `down${n}`;
        const touch = (part: string, from: string, until: string | null, sets: string | null = null): IContact => p.footing(`${foot}${part}`, {}, { from, to: until, sets });
        return raised(n) === foot
          // The foot that comes up leaves as the hop is loaded, the first one as the act sets out.
          ? [...(n === 1 ? p.stands(foot, "begin", "still") : []), ...(n === last ? p.stands(foot, `down${n}`, null) : [])]
          : [touch("Heel", since(n), `loaded${n}`), touch("ToePads", since(n), `takeoff${n}`), touch("ToePads", `landed${n}`, to), touch("Heel", `absorbed${n}`, to, `landed${n}`)];
      });
    }),
    balanced: [{ from: `down${last}`, to: null }],
  };
}

/** Jumps with the feet apart and the arms over the head, and back: `open<n>`, `closed<n>` and `top<n>`. */
function jumpingJack(p: IBody): IExerciseCourse {
  const overhead = p.both({ ...p.reach(0.483, 1.259, 0.034), fingers: { x: -0.2, y: 1, z: 0 }, palm: { x: -1, y: -0.2, z: 0 } }, FINGERS.flat);
  const wide = p.both({ ...p.reach(1.31, 0.345, 0.034), fingers: HEADINGS.outward, palm: HEADINGS.down }, FINGERS.flat);
  const feet = SIDES.map((side) => p.footRaised(side, p.legs({ x: 0.14 * outOf(side), y: 0.075 })));
  const times: readonly number[] = p.times(3);
  const last: number = times.length;
  return {
    positions: times.flatMap((n): readonly IExerciseCourse.IPosition[] => [
      { hips: p.legs({ y: -0.075 }), arms: HANGING, name: `dips${n}`, arrives: 0.3 }, { hips: p.legs({ y: 0.054 }), arms: HANGING, hands: wide, name: `takeoffOut${n}`, arrives: 0.12 },
      { hips: null, arms: HANGING, hands: wide, feet, name: `flyOut${n}`, arrives: 0.09 }, { hips: null, arms: HANGING, hands: overhead, name: `landOut${n}`, arrives: 0.09 }, { hips: p.legs({ y: -0.086 }), arms: HANGING, hands: overhead, sets: `landOut${n}`, name: `open${n}`, arrives: 0.2 },
      { hips: p.legs({ y: 0.011 }), arms: HANGING, hands: wide, name: `takeoffIn${n}`, arrives: 0.14 }, { hips: null, arms: HANGING, hands: wide, feet, name: `flyIn${n}`, arrives: 0.09 }, { hips: null, arms: HANGING, name: `landIn${n}`, arrives: 0.09 },
      { hips: p.legs({ y: -0.054 }), arms: HANGING, sets: `landIn${n}`, name: `closed${n}`, arrives: 0.2 }, { ...STANDS, name: `top${n}`, arrives: 0.25 },
    ]),
    contacts: SIDES.flatMap((side) => FOOT_PARTS.flatMap((part) => [
      ...times.flatMap((n) => [
        p.footing(`${side}${part}`, {}, { from: n === 1 ? "begin" : `landIn${n - 1}`, to: `takeoffOut${n}`, sets: null }), p.footing(`${side}${part}`, p.legs({ x: 0.258 * outOf(side) }), { from: `landOut${n}`, to: `takeoffIn${n}`, sets: null }),
      ]),
      p.footing(`${side}${part}`, {}, { from: `landIn${last}`, to: null, sets: null }),
    ])),
    balanced: [{ from: `top${last}`, to: null }],
  };
}

/** A tall stand for ten seconds: `settled` and `held`. */
function tall(p: IBody, enters: number, pose: IPose): IExerciseCourse {
  return { positions: [{ ...pose, name: "settled", arrives: enters }, { ...pose, name: "held", arrives: 10 }], contacts: p.planted(), balanced: [{ from: "begin", to: null }] };
}

/** The lowest place of a lunge. */
function deep(p: IBody): IPose {
  return { hips: p.legs({ y: -0.43, z: 0.409 }), chest: p.legs({ z: 0.43 }), arms: [5, 10] };
}

/** Legs of the step into a lunge. */
const STRIDE: number = 0.86;

/** Legs by which the weight lets the body rise in a skip of 0.19 s. */
const APEX: number = 0.047;

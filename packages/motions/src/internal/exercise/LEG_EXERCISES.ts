import type { AutoMovieBodySide } from "@automovie/interface";

import { ZERO } from "../statement/ZERO";
import { sum } from "../statement/sum";
import { FINGERS } from "../whole-body/FINGERS";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { HANGING } from "../whole-body/HANGING";
import { HEADINGS } from "../whole-body/HEADINGS";
import { SIDES } from "../whole-body/SIDES";
import { limbsBent } from "../whole-body/limbsBent";
import { otherOf } from "../whole-body/otherOf";
import type { sized } from "../whole-body/sized";
import type { IExerciseCourse } from "./IExerciseCourse";
import { SET_END } from "./SET_END";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";

type IBody = exerciseBody.IBody;
type IPose = IExerciseCourse.IPose;

/**
 * Exercises without a weight in which the legs step, jump or lower the body, and quiet stands.
 *
 * All lengths, degrees and seconds are chosen.
 */
export const LEG_EXERCISES = {
  quarterSquat: (p) => squat(p, { y: -0.108, z: -0.108 }, -0.022),
  halfSquat: (p) => squat(p, { y: -0.247, z: -0.215 }, -0.054),
  squat: (p) => squat(p, { y: -0.505, z: -0.333 }, -0.129),
  lunge: (p) => lunge(p, false),
  twistedLunge: (p) => lunge(p, true),
  splitSquat,
  highKnees: (p) => marching(p, { hip: 90, knee: 85 }),
  buttKicks: (p) => marching(p, { hip: 0, knee: 120 }),
  skip,
  jumpingJack,
  mountainPose: (p) =>
    tall(p, 1.5, {
      ...STANDS,
      hands: p.both(
        {
          ...p.reach(0.414, -0.638, 0.034),
          fingers: HEADINGS.down,
          palm: HEADINGS.ahead,
        },
        FINGERS.flat,
      ),
    }),
  quietStand: (p) => tall(p, 0.5, STANDS),
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/** Both feet stay, the hips go down and back, and level arms go ahead against them: `bottom<n>`, `held<n>` and `top<n>`. */
function squat(p: IBody, hips: sized.IPlace, chest: number): IExerciseCourse {
  const low: IPose = {
    hips: p.legs(hips),
    chest: p.legs({ z: chest }),
    arms: [90, 3],
  };
  return {
    goes: {
      positions: [{ ...STANDS, name: "ready", arrives: 0.4 }],
      balanced: [{ from: "begin", to: null }],
    },
    rests: p.feet(),
    set: p.set(p.same, () => ({
      positions: [
        { ...low, name: "bottom", arrives: 1.5 },
        { ...low, name: "held", arrives: 0.2 },
        { ...STANDS, name: "top", arrives: 1.2 },
        { ...STANDS, name: "rest", arrives: 0.3 },
      ],
    })),
  };
}

/** One foot steps far ahead, both knees bend, and the front leg pushes the body back up to the stand. */
function lunge(p: IBody, twists: boolean): IExerciseCourse {
  return {
    goes: { positions: [], balanced: [{ from: "begin", to: "still" }] }, rests: p.feet(),
    set: p.set(p.turns, (side) => {
      const rear: AutoMovieBodySide = otherOf(side);
      const over: IPose = { hips: null, bears: { [`${rear}Sole`]: 1 }, arms: HANGING };
      const swing: IPose = { hips: null, bears: { [`${rear}ToePads`]: 1 }, arms: HANGING, feet: [p.footRaised(side, p.legs({ y: 0.065, z: HALFWAY }))] };
      const low: IPose = { ...deep(p), ...(twists ? { arms: [70, 10] as const, feet: [p.twisted(p.aside(side, 40), 8)] } : {}) };
      return {
        positions: [
          { ...over, name: "load", arrives: 0.35 }, { ...swing, name: "out", arrives: 0.3 }, { hips: p.legs({ y: -0.14, z: 0.344 }), arms: HANGING, name: "down", arrives: 0.3 },
          { ...low, name: "bottom", arrives: 0.9 }, { ...low, name: "held", arrives: 0.2 }, { hips: p.legs({ y: -0.14, z: 0.323 }), arms: HANGING, name: "pushed", arrives: 0.6 }, { ...swing, name: "in", arrives: 0.3 }, { ...over, name: "top", arrives: 0.3 },
        ],
        // The rear foot stays on its ball while its heel is up.
        lifts: [...FOOT_PARTS.map((part) => ({ part: `${side}${part}`, leaves: "load", comes: "top" })), { part: `${rear}Heel`, leaves: "out", comes: "in" }],
        contacts: p.stands(side, "down", "pushed", p.legs({ z: STRIDE })),
        balanced: [{ from: "begin", to: "load" }, { from: "down", to: "pushed" }],
      };
    }),
    closes: { positions: [{ ...STANDS, name: "stood", arrives: 0.4 }], balanced: [{ from: "begin", to: null }] },
  };
}

/** One step ahead, and then the hips go down and up between feet that stay. */
function splitSquat(p: IBody): IExerciseCourse {
  const low = deep(p);
  const over: IPose = {
    hips: null,
    bears: { [`${p.other}Sole`]: 1 },
    arms: HANGING,
  };
  const high: IPose = { hips: p.legs({ y: -0.14, z: 0.366 }), arms: HANGING };
  const swing: IPose = {
    hips: null,
    bears: { [`${p.other}ToePads`]: 1 },
    arms: HANGING,
    feet: [p.footRaised(p.side, p.legs({ y: 0.065, z: HALFWAY }))],
  };
  return {
    goes: {
      positions: [
        { ...over, name: "load", arrives: 0.35 },
        { ...swing, name: "out", arrives: 0.3 },
        { ...high, name: "apart", arrives: 0.3 },
      ],
      contacts: [
        ...p.stands(p.side, "begin", "load"),
        ...p.stands(p.side, "apart", SET_END, p.legs({ z: STRIDE })),
        p.footing(
          `${p.other}Heel`,
          {},
          { from: "begin", to: "out", sets: null },
        ),
        p.footing(
          `${p.other}ToePads`,
          {},
          { from: "begin", to: null, sets: null },
        ),
      ],
      balanced: [
        { from: "begin", to: "load" },
        { from: "apart", to: SET_END },
      ],
    },
    set: p.set(p.same, () => ({
      positions: [
        { ...low, name: "bottom", arrives: 1.5 },
        { ...low, name: "held", arrives: 0.2 },
        { ...high, name: "top", arrives: 1.2 },
        { ...high, name: "rest", arrives: 0.3 },
      ],
    })),
    closes: {
      positions: [
        { ...swing, name: "in", arrives: 0.3 },
        { ...over, name: "home", arrives: 0.3 },
        { ...STANDS, name: "stood", arrives: 0.4 },
      ],
      contacts: [
        ...p.stands(p.side, "home", null),
        p.footing(`${p.other}Heel`, {}, { from: "in", to: null, sets: null }),
      ],
      balanced: [{ from: "home", to: null }],
    },
  };
}

/** The legs come up in turn, and the arm of the other side goes ahead with each: `top<n>`, `bottom<n>` and `rest<n>`, where the weight is on the foot that stays next. */
function marching(p: IBody, bent: limbsBent.IDegrees): IExerciseCourse {
  /** The weight on one foot while the other leg is the one that comes up. */
  const over = (raised: AutoMovieBodySide): Pick<IPose, "hips" | "bears"> => ({
    hips: null,
    bears: { [`${otherOf(raised)}Sole`]: 1 },
  });
  return {
    goes: {
      positions: [
        { ...over(p.side), arms: HANGING, name: "load", arrives: 0.4 },
      ],
      balanced: [{ from: "begin", to: "load" }],
    },
    rests: p.feet(),
    set: p.set(p.pairs, (leg) => ({
      positions: [
        {
          ...over(leg),
          arms: HANGING,
          bends: limbsBent(bent, [leg]),
          hands: {
            [otherOf(leg)]: { arm: [35, 85] },
            [leg]: { arm: [-25, 75] },
          },
          name: "top",
          arrives: 0.35,
        },
        { hips: {}, arms: [0, 60], name: "bottom", arrives: 0.35 },
        { ...over(otherOf(leg)), arms: [0, 60], name: "rest", arrives: 0.1 },
      ],
      lifts: FOOT_PARTS.map((part) => ({
        part: `${leg}${part}`,
        leaves: "begin",
        comes: "bottom",
      })),
    })),
    closes: {
      positions: [{ ...STANDS, name: "stood", arrives: 0.5 }],
      balanced: [{ from: "begin", to: null }],
    },
  };
}

/**
 * One knee after the other drives up while the other leg hops, and the arms go against the legs:
 * `loaded<n>`, `takeoff<n>`, `apex<n>`, `landed<n>`, `absorbed<n>` and `down<n>`.
 */
function skip(p: IBody): IExerciseCourse {
  return {
    goes: { positions: [], balanced: [{ from: SET_END, to: null }] },
    // Rock over the width of the pad. Pitch and yaw in one rotation vector would tip that edge onto a corner.
    rests: p.feet().map((rest): IExerciseCourse.IRest => rest.part.endsWith("ToePads") ? {
      ...rest,
      on: (span, lay) => {
        const contact = rest.on(span, lay);
        return { ...contact, hold: { ...contact.hold, turnY: ZERO, turnZ: ZERO } };
      },
    } : rest),
    set: p.set(p.pairs, (side) => {
      const bears: AutoMovieBodySide = otherOf(side);
      // The raised leg keeps its bend against the hips, and so flies with them.
      const hop: Pick<IPose, "arms" | "hands" | "bends"> = {
        arms: HANGING, hands: { [side]: { fingers: FINGERS.eased, arm: [-20, 90] }, [bears]: { fingers: FINGERS.eased, arm: [45, 90] } }, bends: limbsBent({ hip: 90, knee: 90 }, [side]),
      };
      /** So many legs higher, over the toes that bear. */
      const over = (rises: number): Pick<IPose, "hips" | "bears"> => ({ hips: p.risen(rises), bears: { [`${bears}ToePads`]: 1 } });
      // Meet the floor on the same high toes, then sink as the heel comes down.
      const high = over(0.043);
      return {
        positions: [
          { ...over(-0.064), ...hop, name: "loaded", arrives: 0.25 }, { ...high, ...hop, name: "takeoff", arrives: 0.13 },
          { hips: null, ...hop, name: "apex", arrives: 0.095 }, { ...high, ...hop, name: "landed", arrives: 0.095 },
          { ...over(-0.053), ...hop, name: "absorbed", arrives: 0.13 }, { ...STANDS, hands: p.armed([10, 60]), name: "down", arrives: 0.2 },
        ],
        lifts: [
          // The foot that comes up leaves as the hop is loaded.
          ...FOOT_PARTS.map((part) => ({ part: `${side}${part}`, leaves: "begin", comes: "down" })),
          { part: `${bears}Heel`, leaves: "loaded", comes: "absorbed", sets: "landed" }, { part: `${bears}ToePads`, leaves: "takeoff", comes: "landed" },
        ],
      };
    }),
  };
}

/** Jumps with the feet apart and the arms over the head, and back: `open<n>`, `closed<n>` and `top<n>`. */
function jumpingJack(p: IBody): IExerciseCourse {
  const overhead = p.both(
    {
      ...p.reach(0.483, 1.259, 0.034),
      fingers: { x: -0.2, y: 1, z: 0 },
      palm: { x: -1, y: -0.2, z: 0 },
    },
    FINGERS.flat,
  );
  const wide = p.both(
    {
      ...p.reach(1.31, 0.345, 0.034),
      fingers: HEADINGS.outward,
      palm: HEADINGS.down,
    },
    FINGERS.flat,
  );
  const feet = SIDES.map((side) =>
    p.footRaised(side, p.legs({ x: p.aside(side, 0.14), y: 0.075 })),
  );
  return {
    goes: { positions: [], balanced: [{ from: SET_END, to: null }] },
    rests: p.feet(),
    set: p.set(p.same, () => ({
      positions: [
        {
          hips: p.legs({ y: -0.075 }),
          arms: HANGING,
          name: "dips",
          arrives: 0.3,
        },
        {
          hips: p.legs({ y: 0.054 }),
          arms: HANGING,
          hands: wide,
          name: "takeoffOut",
          arrives: 0.12,
        },
        {
          hips: null,
          arms: HANGING,
          hands: wide,
          feet,
          name: "flyOut",
          arrives: 0.09,
        },
        {
          hips: null,
          arms: HANGING,
          hands: overhead,
          name: "landOut",
          arrives: 0.09,
        },
        {
          hips: p.legs({ y: -0.086 }),
          arms: HANGING,
          hands: overhead,
          name: "open",
          arrives: 0.2,
        },
        {
          hips: p.legs({ y: 0.011 }),
          arms: HANGING,
          hands: wide,
          name: "takeoffIn",
          arrives: 0.14,
        },
        {
          hips: null,
          arms: HANGING,
          hands: wide,
          feet,
          name: "flyIn",
          arrives: 0.09,
        },
        { hips: null, arms: HANGING, name: "landIn", arrives: 0.09 },
        {
          hips: p.legs({ y: -0.054 }),
          arms: HANGING,
          name: "closed",
          arrives: 0.2,
        },
        { ...STANDS, name: "top", arrives: 0.25 },
      ],
      lifts: SIDES.flatMap((side) =>
        FOOT_PARTS.map((part) => ({
          part: `${side}${part}`,
          leaves: "takeoffOut",
          comes: "landIn",
        })),
      ),
      contacts: SIDES.flatMap((side) =>
        p.stands(
          side,
          "landOut",
          "takeoffIn",
          p.legs({ x: p.aside(side, 0.258) }),
        ),
      ),
    })),
  };
}

/** A tall stand for ten seconds: `settled` and `held`. */
function tall(p: IBody, enters: number, pose: IPose): IExerciseCourse {
  return {
    goes: {
      positions: [
        { ...pose, name: "settled", arrives: enters },
        { ...pose, name: "held", arrives: 10 },
      ],
      contacts: p.planted(),
      balanced: [{ from: "begin", to: null }],
    },
  };
}

/** The lowest place of a lunge. */
function deep(p: IBody): IPose {
  return {
    hips: p.legs({ y: -0.43, z: 0.409 }),
    chest: p.legs({ z: 0.43 }),
    arms: [5, 10],
  };
}

/** Legs of the step into a lunge, and to its middle. */
const STRIDE: number = 0.86;
const HALFWAY: sized.IShare = sum({ value: STRIDE, factor: 0.5 });

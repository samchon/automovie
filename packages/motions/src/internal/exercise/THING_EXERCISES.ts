import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
} from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import { OPEN_TURNS } from "../statement/OPEN_TURNS";
import { ZERO } from "../statement/ZERO";
import { bounded } from "../statement/bounded";
import { sum } from "../statement/sum";
import { FINGERS } from "../whole-body/FINGERS";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { limbsBent } from "../whole-body/limbsBent";
import { otherOf } from "../whole-body/otherOf";
import { tilted } from "../whole-body/tilted";
import { EXERCISE } from "./EXERCISE";
import type { IExerciseCourse } from "./IExerciseCourse";
import { SET_END } from "./SET_END";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";
import { pushUp } from "./pushUp";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBody = exerciseBody.IBody;
type IPose = IExerciseCourse.IPose;

/**
 * Exercises on a wall, a bench or a box.
 *
 * All lengths, degrees and seconds are chosen, for a bench and a box about as high as a knee and a
 * ledge as high as the hips for the raised hands. What bears the body holds it on the thing as it is.
 */
export const THING_EXERCISES = {
  wallSit, bulgarianSplitSquat, stepUp,
  // The hands are on something as high as the hips.
  inclinePushUp: (p) => pushUp(p, {
    folds: { hips: null, leans: 50, bends: limbsBent({ knee: 15 }) }, back: p.leg(-0.342), palms: (
      side,
      span,
    ) => p.floor.palm(side, p.legs({ x: 0.235, z: 0 }), span, p.on.site),
  }),
  // The feet are on it, and come straight down onto it.
  declinePushUp: (p) => pushUp(p, {
    lift: null, toes: (side, span) => ({ a: AutoMovieMotionFrame.beside(p.on.site, p.legs({ x: p.aside(side, 0.096) })), b: p.part(`${side}ToePads`), hold: PLACED, begin: cleared(p), ...span }),
  }),
  benchDip: (p) => benchDip(p, 90),
  shallowBenchDip: (p) => benchDip(p, 40),
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/** The back comes to a wall as the thighs come level, and stays on it for two seconds, once: `seated`, `release` and `stood`. */
function wallSit(p: IBody): IExerciseCourse {
  const low: IPose = {
    hips: null,
    leans: 0,
    bends: limbsBent({ hip: 90, knee: 90 }),
    arms: [15, 20],
  };
  const kept = { type: "kept", at: EXERCISE.at("goes/seated") } as const;
  return { goes: {
    positions: [{ ...low, name: "seated", arrives: 1.2 }, { ...low, name: "release", arrives: 2 }, { hips: null, leans: 40, bends: limbsBent({ knee: 75 }), arms: [40, 10], name: "leaves", arrives: 0.6 }, { ...STANDS, name: "stood", arrives: 0.6 }],
    contacts: [
      ...p.planted(),
      // The wall faces ahead, as the back does behind the person.
      ...["lowerBack", "upperBack"].map((part): IContact => ({ a: p.on.site, b: p.part(part), hold: { ...tilted(30), x: kept, y: ZERO, z: kept }, from: "seated", to: "release", sets: "still" })),
    ],
    balanced: [{ from: "begin", to: "still" }, { from: "stood", to: null }],
  } };
}

/** The rear foot lies with its upper side on a bench behind, and the leg that works lowers and lifts the body: `low<n>`, `held<n>`, `high<n>` and `rest<n>`. */
function bulgarianSplitSquat(p: IBody): IExerciseCourse {
  const over: IPose = {
    hips: null,
    bears: { [`${p.side}Sole`]: 1 },
    arms: HANGING,
  };
  /** Most of the weight stays on the front foot. */
  const bears = { [`${p.side}Sole`]: 0.7, [`${p.other}FootTop`]: 0.3 } as const;
  const high: IPose = {
    hips: null,
    bears,
    bends: limbsBent({ knee: 10 }, [p.side]),
    arms: HANGING,
  };
  const low: IPose = { hips: p.risen(-0.409), bears, leans: 20, arms: [25, 5] };
  return {
    goes: {
      positions: [
        { ...over, name: "load", arrives: 0.4 },
        { ...over, name: "lifts", arrives: 0.4 },
        { ...high, name: "on", arrives: 0.4 },
      ],
      contacts: [
        ...p.stands(p.side, "begin", null),
        ...p.stands(p.other, "begin", "load"),
        {
          a: p.on.site,
          b: p.part(`${p.other}FootTop`),
          hold: along(p),
          begin: cleared(p),
          end: cleared(p),
          from: "on",
          to: SET_END,
          sets: null,
        },
      ],
      balanced: [
        { from: "begin", to: "load" },
        { from: "on", to: SET_END },
      ],
    },
    set: p.set(p.same, () => ({
      positions: [
        { ...low, name: "low", arrives: 1.4 },
        { ...low, name: "held", arrives: 0.3 },
        { ...high, name: "high", arrives: 1 },
        { ...high, name: "rest", arrives: 0.4 },
      ],
    })),
    closes: {
      positions: [
        { ...over, name: "off", arrives: 0.4 },
        { ...over, name: "home", arrives: 0.4 },
        { ...STANDS, name: "rest", arrives: 0.4 },
      ],
      contacts: p.stands(p.other, "home", null),
      balanced: [{ from: "home", to: null }],
    },
  };
}

/** The foot that works goes on a box and lifts the body there, and the other foot goes down first: `on<n>`, `follows<n>`, `high<n>`, `down<n>` and `home<n>`. */
function stepUp(p: IBody): IExerciseCourse {
  const { site } = p.on;
  const over = (bears: NonNullable<IPose["bears"]>): IPose => ({
    hips: null,
    bears,
    arms: HANGING,
  });
  const onBox = (foot: AutoMovieBodySide, from: string, to: string) => ({
    a: AutoMovieMotionFrame.beside(site, p.legs({ x: p.aside(foot, 0.096) })),
    b: p.part(`${foot}Sole`),
    begin: cleared(p),
    end: cleared(p),
    from,
    to,
    sets: null,
  });
  return {
    goes: { positions: [], balanced: [{ from: "begin", to: "still" }] }, rests: p.feet(),
    set: p.set(p.turns, (lead) => {
      const follows: AutoMovieBodySide = otherOf(lead);
      const [up, low, toes] = [`${lead}Sole`, `${follows}Sole`, `${follows}ToePads`];
      /** One foot on the box and the other one on the ground. */
      const landed: IPose = over({ [toes]: 0.6, [up]: 0.4 });
      return {
        positions: [
          { ...over({ [low]: 1 }), name: "load", arrives: 0.35 }, { ...over({ [low]: 1 }), name: "lift", arrives: 0.3 }, { ...landed, name: "on", arrives: 0.3 },
          { ...over({ [toes]: 0.25, [up]: 0.75 }), leans: 25, name: "drives", arrives: 0.3 }, { ...over({ [up]: 1 }), name: "follows", arrives: 0.35 }, { ...over({ [up]: 0.5, [low]: 0.5 }), bends: limbsBent({ knee: 0 }), name: "high", arrives: 0.35 },
          { ...over({ [up]: 1 }), name: "turns", arrives: 0.4 }, { ...over({ [up]: 1 }), name: "lowers", arrives: 0.56 }, { ...landed, name: "down", arrives: 0.84 }, { ...over({ [low]: 1 }), name: "leaves", arrives: 0.3 },
          { name: "home", arrives: 0.3, ...STANDS },
        ],
        lifts: [
          ...FOOT_PARTS.map((part) => ({ part: `${lead}${part}`, leaves: "load", comes: "home" })),
          // The toes reach the ground first behind the body, and the heel goes down over them.
          { part: `${follows}Heel`, leaves: "lift", comes: "leaves", sets: "down" }, { part: toes, leaves: "drives", comes: "down" },
        ],
        contacts: [onBox(lead, "on", "down"), onBox(follows, "high", "turns")],
        balanced: [{ from: "begin", to: "load" }, { from: "high", to: "turns" }],
      };
    }),
    closes: { positions: [{ ...STANDS, name: "rest", arrives: 0.4 }], balanced: [{ from: "begin", to: null }] },
  };
}

/** Both palms on the edge of a bench behind the body and both heels far ahead, the elbows lower the hips in front of the bench: `bottom<n>`, `held<n>`, `top<n>` and `rest<n>`. */
function benchDip(p: IBody, elbow: number): IExerciseCourse {
  const flat = { fingers: FINGERS.flat } as const;
  /** Close before the bench, as high as the arms have the hips. */
  const dips = (bent: number): IPose => ({
    hips: { ...p.legs({ z: -0.1 }), y: null },
    leans: -10,
    bends: limbsBent({ elbow: bent }),
    arms: HANGING,
    hands: { left: flat, right: flat },
  });
  const [top, bottom] = [dips(5), dips(elbow)];
  const step = (side: AutoMovieBodySide): IPose => ({
    ...top,
    feet: [
      p.footRaised(
        side,
        p.legs({ y: 0.065, z: sum({ value: HEELS, factor: 0.5 }) }),
      ),
    ],
  });
  return {
    goes: {
      positions: [
        { ...top, name: "props", arrives: 0.9 },
        { ...step(p.side), name: "firstOut", arrives: 0.3 },
        { ...top, name: "firstAhead", arrives: 0.3 },
        { ...step(p.other), name: "secondOut", arrives: 0.3 },
        { ...top, name: "ready", arrives: 0.4 },
      ],
      contacts: SIDES.flatMap((side) => {
        const [leaves, comes] = side === p.side
          ? ["props", "firstAhead"]
          : ["firstAhead", "ready"];
        return [
          ...p.stands(side, "begin", leaves),
          p.footing(`${side}Heel`, p.legs({ z: HEELS }), {
            from: comes,
            to: null,
            sets: null,
          }),
          p.floor.palm(
            side,
            p.legs({ x: 0.269, z: 0.108 }),
            { from: "props", to: null, sets: "still" },
            p.on.site,
          ),
        ];
      }),
      balanced: [{ from: "begin", to: "props" }],
    },
    set: p.set(p.same, () => ({
      positions: [
        { ...bottom, name: "bottom", arrives: 1.4 },
        { ...bottom, name: "held", arrives: 0.3 },
        { ...top, name: "top", arrives: 1 },
        { ...top, name: "rest", arrives: 0.5 },
      ],
    })),
  };
}

/** A foot comes straight down onto a thing from over its edge, and leaves it the same way: share of a leg. */
function cleared(p: IBody) {
  return { over: 0, clear: p.leg(0.129) } as const;
}

/** Legs ahead to the heels of a bench dip. */
const HEELS: number = 0.667;

/** The ball of the foot stays, however the foot stands over it. */
const PLACED: IAutoMovieDirections = {
  x: ZERO,
  y: ZERO,
  z: ZERO,
  ...OPEN_TURNS,
};

/** The same anywhere along a bench that lies across. */
function along(p: IBody): IAutoMovieDirections {
  return { ...PLACED, x: bounded(p.leg(0.323)) };
}

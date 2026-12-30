import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import { FINGERS } from "../whole-body/FINGERS";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { HANGING } from "../whole-body/HANGING";
import { HEADINGS } from "../whole-body/HEADINGS";
import { SIDES } from "../whole-body/SIDES";
import { limbsBent } from "../whole-body/limbsBent";
import { tilted } from "../whole-body/tilted";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";
import type { repeatedExercise } from "./repeatedExercise";

type IBody = exerciseBody.IBody;
type IPlace = NonNullable<IExerciseCourse.IHand["at"]>;

/** Exercises on both feet, or on one, that go from a start to an effort and back. All lengths, degrees and seconds are chosen. */
export const STANDING_EXERCISES = {
  arabesque: (p) => ({
    tempo: [1, 0.5, 1], pause: 0.3, start: { ...overOther(p), arms: HANGING, feet: [p.floor.raised(`${p.side}Foot`, p.legs({ y: 0.172, z: -0.161 }))] },
    effort: {
      ...overOther(p), leans: 40, arms: HANGING, feet: [p.floor.raised(`${p.side}Foot`, p.legs({ y: 0.441, z: -0.849 }))],
      hands: { [p.other]: { at: { ...p.reach(0.345, 0.724, 0.862), fingers: { x: 0, y: 0.4, z: 0.9 }, palm: HEADINGS.down } }, [p.side]: { at: { ...p.reach(1.034, 0.207, -0.345), fingers: { x: 0.9, y: 0, z: -0.4 }, palm: HEADINGS.down } } },
    },
    lifts: { parts: FOOT_PARTS.map((part) => `${p.side}${part}`), since: "ready" },
  }),
  // Up in front, over the head, and down behind.
  armCircles: (p) => ({
    tempo: [0.5, 0, 0.5], pause: 0, start: { ...STANDS, hands: p.armed([0, 3]) }, passes: [{ ...STANDS, arrives: 0.5, hands: p.armed([90, 3]) }],
    effort: { ...STANDS, hands: p.armed([172, 5]) }, returns: [{ ...STANDS, arrives: 0.5, hands: p.both({ ...p.reach(1.207, 0.345, -0.414), fingers: { x: 0.9, y: 0, z: -0.45 }, palm: HEADINGS.ahead }) }],
  }),
  backSquat: (p) => ({
    tempo: [1.5, 0.2, 1.2], pause: 0.3, start: { ...STANDS, hands: p.both(yoke(p)) }, effort: { ...squat(p), arms: HANGING, hands: p.both(yoke(p)) },
  }),
  bentOverRow: (p) => ({
    tempo: [0.9, 0.2, 1.1], pause: 0.3, start: { ...hinge(p), chest: p.legs({ z: 0.054 }), arms: [55, 5] }, effort: { ...hinge(p), chest: p.legs({ z: 0.054 }), arms: [-20, 75] },
  }),
  calfRaise: () => ({
    tempo: [0.8, 0.3, 1], pause: 0.3, start: STANDS, effort: { hips: null, arms: HANGING, bends: limbsBent({ knee: 0, ankle: -25 }) }, lifts: { parts: SIDES.map((
      foot,
    ) => `${foot}Heel`), since: "effort" },
  }),
  chestStretch: (p) => ({
    tempo: [1, 1, 1], pause: 0.3, start: { ...STANDS, hands: p.both({ ...p.reach(0.345, 0.31, 0.948), fingers: HEADINGS.ahead, palm: HEADINGS.inward }) },
    effort: { ...STANDS, hands: p.both({ ...p.reach(1.207, 0.31, -0.379), fingers: { x: 0.9, y: 0, z: -0.4 }, palm: HEADINGS.ahead }) },
  }),
  chestTrap: (p) => ({
    tempo: [0.3, 0.2, 0.5], pause: 0.3, start: { ...STANDS, hands: p.both({ ...p.reach(0.724, -0.086, 0.431), fingers: HEADINGS.ahead, palm: HEADINGS.down }) },
    effort: { hips: p.legs({ y: -0.097, z: 0.054 }), chest: p.legs({ z: -0.054 }), arms: HANGING, hands: p.both({ ...p.reach(0.948, 0.138, 0.345), fingers: { x: 0.4, y: 0.3, z: 0.9 }, palm: HEADINGS.down }) },
  }),
  closedHold: (p) => ({
    tempo: [0.8, 1.5, 0.8], pause: 0.3, start: STANDS,
    effort: {
      ...STANDS,
      hands: {
        [p.side]: { fingers: FINGERS.eased, at: { ...p.reach(0.103, 0.172, 0.655), fingers: { x: -0.85, y: 0.1, z: 0.5 }, palm: { x: -0.5, y: 0, z: -0.85 } } },
        [p.other]: { fingers: FINGERS.cupped, at: { ...p.reach(1.034, 0.379, 0.483), fingers: { x: 0.6, y: 0.6, z: 0.4 }, palm: HEADINGS.ahead } },
      },
    },
  }),
  curl: (p) => ({
    tempo: [1, 0.2, 1.2], pause: 0.3, start: { ...STANDS, hands: p.both({ ...p.reach(0.379, -0.638, 0.034), fingers: HEADINGS.down, palm: HEADINGS.ahead }) },
    effort: { ...STANDS, hands: p.both({ ...p.reach(0.379, 0.259, 0.379), fingers: { x: 0, y: 0.7, z: 0.7 }, palm: { x: 0, y: 0.7, z: -0.7 } }) },
  }),
  deadlift: (p) => ({
    tempo: [1.4, 0.2, 1.4], pause: 0.3, start: STANDS, effort: { hips: p.legs({ y: -0.409, z: -0.355 }), chest: p.legs({ z: -0.075 }), arms: [57, 3] },
  }),
  frontRaise: (p) => ({
    tempo: [1, 0.2, 1.2], pause: 0.3, start: { ...STANDS, hands: p.armed([0, 3, 0, 90]) }, effort: { ...STANDS, hands: p.armed([90, 3, 0, 90]) },
  }),
  frontSquat: (p) => {
    const elbows = SIDES.map((arm) => p.onChest(`${arm}LowerArm`, arm, 0.362, 0.19, 0.431));
    return { tempo: [1.5, 0.2, 1.2], pause: 0.3, start: { hips: {}, arms: [70, 140], feet: elbows }, effort: { ...squat(p), arms: [70, 140], feet: elbows } };
  },
  gobletSquat: (p) => {
    const hands = p.both({ ...p.reach(0.103, 0.103, 0.448), fingers: { x: 0, y: 0.8, z: 0.6 }, palm: HEADINGS.inward });
    return { tempo: [1.5, 0.2, 1.2], pause: 0.3, start: { ...STANDS, hands }, effort: { ...squat(p), arms: HANGING, hands } };
  },
  goodMorning: (p) => ({
    tempo: [1.5, 0.2, 1.3], pause: 0.3, start: { ...STANDS, hands: p.both(yoke(p)) }, effort: { ...hinge(p), arms: HANGING, hands: p.both(yoke(p)) },
  }),
  // Between the thighs, and up to the height of the chest by a push of the hips.
  kettlebellSwing: (p) => ({
    tempo: [0.7, 0, 0.7], pause: 0, wide: 0.151, start: { hips: p.legs({ y: -0.129, z: -0.269 }), chest: p.legs({ z: 0.022 }), arms: HANGING, hands: p.armed([30, 5, -14]) }, effort: { ...STANDS, hands: p.armed([86, 3, -21]) },
  }),
  lateralRaise: (p) => ({
    tempo: [1, 0.2, 1.2], pause: 0.3, start: STANDS, effort: { ...STANDS, hands: p.both({ ...p.reach(1.31, 0.31, 0.069), fingers: HEADINGS.outward, palm: HEADINGS.down }) },
  }),
  legSwings: (p) => ({
    tempo: [0.7, 0, 0.7], pause: 0, start: { ...overOther(p), arms: HANGING, feet: [p.floor.raised(`${p.side}Foot`, p.legs({ y: 0.161, z: -0.323 }))] },
    effort: { ...overOther(p), arms: HANGING, feet: [p.floor.raised(`${p.side}Foot`, p.legs({ y: 0.355, z: 0.656 }))] }, lifts: { parts: FOOT_PARTS.map((
      part,
    ) => `${p.side}${part}`), since: "ready" },
  }),
  // From the other shoulder down over the front of the thigh.
  lowBlock: (p) => ({
    tempo: [0.4, 0.4, 0.5], pause: 0.3, start: blocking(p, { ...p.reach(-0.207, 0.379, 0.31), fingers: { x: -0.7, y: 0.7, z: 0 }, palm: HEADINGS.back }),
    effort: blocking(p, { ...p.reach(0.259, -0.466, 0.483), fingers: { x: -0.1, y: -0.8, z: 0.6 }, palm: { x: 0, y: -0.6, z: -0.8 } }),
  }),
  overheadPress: (p) => {
    const hand = { fingers: HEADINGS.up, palm: HEADINGS.ahead } as const;
    return { tempo: [1, 0.2, 1.2], pause: 0.3, start: { ...STANDS, hands: p.both({ ...p.reach(0.517, 0.466, 0.172), ...hand }) }, effort: { ...STANDS, hands: p.both({ ...p.reach(0.345, 1.31, 0.034), ...hand }) } };
  },
  // From the hip up over the forehead, with the elbow lower and to its own side.
  risingBlock: (p) => ({
    tempo: [0.4, 0.4, 0.5], pause: 0.3, start: blocking(p, atHip(p)), effort: blocking(p, { ...p.reach(-0.034, 0.897, 0.466), fingers: { x: -0.9, y: 0.4, z: 0 }, palm: { x: 0.1, y: 0.2, z: 1 } }),
  }),
  romanianDeadlift: (p) => ({
    tempo: [1.5, 0.2, 1.3], pause: 0.3, start: STANDS, effort: { ...hinge(p), arms: [60, 3] },
  }),
  // Both shoulders come up from where they were, with arms that hang from them.
  shrug: (p) => ({
    tempo: [0.5, 0.3, 0.6], pause: 0.3, start: { ...STANDS, hands: p.armed([0, 3]) }, effort: { ...STANDS, hands: p.armed([0, 3]), feet: SIDES.map((
      arm,
    ) => p.gone(`${arm}UpperArm`, p.legs({ y: 0.048 }))) },
  }),
  // The hips sink with the weight on one foot as the chest turns to it, and then on the other one.
  streetRock: (p) => ({
    tempo: [0.2, 0, 0.4], pause: 0, start: { hips: p.legs({ x: p.aside(p.side, 0.054), y: -0.032 }), arms: [10, 70], feet: [p.twisted(p.aside(p.side, 18))] }, passes: [{ arrives: 0.2, hips: p.legs({ y: -0.011 }), arms: [0, 70], feet: [p.twisted(0)] }],
    effort: { hips: p.legs({ x: p.aside(p.other, 0.054), y: -0.032 }), arms: [10, 70], feet: [p.twisted(p.aside(p.other, 18))] },
  }),
  thighTrap: (p) => ({
    tempo: [0.4, 0.2, 0.5], pause: 0.3, start: { ...overOther(p), arms: HANGING }, effort: { ...overOther(p), arms: [15, 20], feet: [p.floor.raised(`${p.side}Foot`, p.legs({ y: 0.559, z: 0.409 }))] },
    lifts: { parts: FOOT_PARTS.map((part) => `${p.side}${part}`), since: "effort" },
  }),
  // The forearms fold behind the head under upper arms that stay up.
  tricepsExtension: () => ({
    tempo: [1, 0.2, 1.2], pause: 0.3, start: { hips: {}, arms: [170, 115] }, effort: { hips: {}, arms: [172, 5] },
  }),
  tricepsStretch: (p) => ({
    tempo: [1, 1.5, 1], pause: 0.3, start: STANDS,
    effort: {
      ...STANDS, hands: { [p.side]: { fingers: FINGERS.flat }, [p.other]: { fingers: FINGERS.cupped } }, feet: [p.onChest(`${p.side}LowerArm`, p.side, 0.276, 0.776, -0.034)],
      meets: [[`${p.side}Palm`, AutoMovieMotionFrame.facing(AutoMovieMotionFrame.beside(p.part("upperBack"), { x: p.leg(p.aside(p.side, 0.043)) })), tilted(35)], [`${p.other}Palm`, AutoMovieMotionFrame.facing(p.part(`${p.side}Elbow`)), tilted(60)]],
    },
  }),
} as const satisfies Record<string, (p: IBody) => repeatedExercise.IRow>;

/** Down until the thighs are level. */
function squat(p: IBody) {
  return {
    hips: p.legs({ y: -0.505, z: -0.333 }),
    chest: p.legs({ z: -0.129 }),
  };
}

/** The trunk 60 degrees over nearly straight legs. */
function hinge(p: IBody) {
  return {
    hips: p.legs({ y: -0.048, z: -0.215 }),
    chest: p.legs({ z: 0.075 }),
  };
}

/** The hips over the foot that stays while the side that works is in the air. */
function overOther(p: IBody): Pick<IExerciseCourse.IPose, "hips" | "bears"> {
  return { hips: null, bears: { [`${p.other}Sole`]: 1 } };
}

/** A hand that holds a bar behind the neck. */
function yoke(p: IBody): IPlace {
  return {
    ...p.reach(0.621, 0.414, -0.069),
    fingers: HEADINGS.up,
    palm: HEADINGS.ahead,
  };
}

function atHip(p: IBody): IPlace {
  return {
    ...p.reach(0.379, -0.345, 0.034),
    fingers: HEADINGS.ahead,
    palm: HEADINGS.up,
  };
}

/** One fist at a place, and the one that does not work at the hip. */
function blocking(p: IBody, at: IPlace): IExerciseCourse.IPose {
  return {
    ...STANDS,
    hands: {
      [p.side]: { fingers: FINGERS.fist, at },
      [p.other]: { fingers: FINGERS.fist, at: atHip(p) },
    },
  };
}

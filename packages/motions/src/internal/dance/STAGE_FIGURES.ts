import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;

/** Where the ball of each foot stands in a ballet position, in foot lengths from between the heels, and its turnout. */
export interface IBalletPosition {
  /** The supporting foot, the left one of a figure done on the right. */
  readonly support: { readonly out: number; readonly ahead: number; readonly turnout: number };

  /** The working foot. */
  readonly working: { readonly out: number; readonly ahead: number; readonly turnout: number };
}

/** The positions of the feet. The numbers are authored choices for a turnout of 60 degrees at each hip. */
export const BALLET_POSITIONS = {
  /** Heel to heel. */
  first: {
    support: { out: 0.65, ahead: 0.35, turnout: 60 }, working: { out: 0.65, ahead: 0.35, turnout: 60 },
  },

  /** The same with a foot's length between the heels. */
  second: {
    support: { out: 1.2, ahead: 0.35, turnout: 60 }, working: { out: 1.2, ahead: 0.35, turnout: 60 },
  },

  /** The working foot a step ahead of the other. */
  fourth: {
    support: { out: 0.45, ahead: -0.45, turnout: 60 }, working: { out: 0.45, ahead: 1.05, turnout: 60 },
  },

  /** The working foot close before the other, heel to toe. */
  fifth: {
    support: { out: 0.3, ahead: 0.05, turnout: 60 }, working: { out: 0.3, ahead: 0.55, turnout: 60 },
  },
} as const satisfies Readonly<Record<string, IBalletPosition>>;

/** Rounded arms low before the body, before the chest, out to the sides and over the head. */
const LOW = { shoulder: 20, raise: 18, elbow: 35, twist: -20 } as const;
const BEFORE = { shoulder: 65, raise: 25, elbow: 55, twist: -40 } as const;
const OPEN = { shoulder: 15, raise: 75, elbow: 25 } as const;
const OVER = { shoulder: 160, raise: 25, elbow: 40 } as const;

/** Straight legs turned out from the hip. */
const TURNED = { turn: 60, spread: 8 } as const;
const PROUD = { chest: [-4, 0, 0], spine: [0, 0, 0] } as const satisfies Shape["trunk"];

/** The shapes of the ballet figures, authored for a right working leg. */
export const BALLET_SHAPES = {
  /** At rest in a position. */
  stand: { trunk: PROUD, both: { ...TURNED, ...LOW } },

  /** The knees open over the toes with the heels down. */
  demi: { trunk: PROUD, both: { hip: 32, spread: 32, turn: 60, knee: 62, ankle: 30, ...OPEN } },

  /** The deepest bend, the heels let go. */
  grand: { trunk: PROUD, both: { hip: 70, spread: 45, turn: 60, knee: 135, ankle: 25, toes: 35, ...OPEN } },

  /** On the balls of straight legs with the arms over the head. */
  releve: { trunk: PROUD, both: { ...TURNED, ankle: -45, toes: 50, ...OVER } },

  /** On one leg, the other foot drawn up to the knee and the arms round before the chest. */
  passe: {
    trunk: PROUD,
    left: { ...TURNED, ankle: -45, toes: 50, ...BEFORE },
    right: { hip: 75, spread: 45, turn: 60, knee: 115, ankle: -45, ...BEFORE },
  },

  /** The working arm ahead and the other one out, the trunk a little over the supporting leg. */
  arabesque: {
    trunk: { pitch: 18, spine: [-14, 0, 0], chest: [-10, 0, 0] },
    left: { ...TURNED, hip: 18, shoulder: 95, elbow: 5 },
    right: { turn: 45, ankle: -45, shoulder: 10, raise: 85, elbow: 5 },
  },
} as const satisfies Readonly<Record<string, Shape>>;

/** The shapes of a Charleston, authored for a kick of the right leg. */
export const CHARLESTON_SHAPES = {
  /** Both feet down, the knees soft and turned in. */
  home: {
    trunk: { pitch: 8 },
    both: { hip: 22, knee: 34, ankle: 14, turn: -14, elbow: 85, shoulder: 5, raise: 25 },
  },

  /** The right leg kicks ahead and the left arm swings with it. */
  ahead: {
    trunk: { pitch: -4, spine: [0, 0, 12] },
    left: { hip: 8, knee: 18, ankle: 10, turn: 14, shoulder: 60, elbow: 85, raise: 15 },
    right: { hip: 70, knee: 20, ankle: -30, shoulder: -35, elbow: 85, raise: 15 },
  },

  /** The left leg kicks behind with the trunk forward. */
  behind: {
    trunk: { pitch: 20, spine: [0, 0, -12] },
    left: { hip: -20, knee: 55, ankle: -35, shoulder: -35, elbow: 85, raise: 15 },
    right: { hip: 25, knee: 25, ankle: 12, turn: 14, shoulder: 60, elbow: 85, raise: 15 },
  },
} as const satisfies Readonly<Record<string, Shape>>;

/** The shapes of a celebration. */
export const CELEBRATION_SHAPES = {
  /** Loaded for the next hop, the bent arms by the head. */
  loaded: { trunk: { pitch: 6 }, both: { hip: 38, knee: 62, ankle: 26, shoulder: 110, raise: 35, elbow: 95 } },

  /** Off the floor, the arms thrown up. */
  air: { trunk: { pitch: 0, neck: -12 }, both: { hip: 5, knee: 12, ankle: -30, shoulder: 150, raise: 35, elbow: 20 } },

  /** On one ball of the foot, the right knee drawn up. */
  turning: {
    trunk: { neck: -8 }, both: { shoulder: 150, raise: 45, elbow: 25 },
    left: { knee: 8, ankle: -20, toes: 20 }, right: { hip: 45, knee: 80, ankle: -15 },
  },
} as const satisfies Readonly<Record<string, Shape>>;

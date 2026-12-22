import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;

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

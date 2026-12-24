import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { bearingLeg } from "./bearingLeg";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;

/** Rounded arms low before the body, before the chest, out to the sides and over the head. */
const LOW = { shoulder: 20, raise: 18, elbow: 35, twist: -20 } as const;
const BEFORE = { shoulder: 65, raise: 25, elbow: 55, twist: -40 } as const;
const OPEN = { shoulder: 15, raise: 75, elbow: 25 } as const;
const OVER = { shoulder: 160, raise: 25, elbow: 40 } as const;
const PROUD = {
  chest: [-4, 0, 0],
  spine: [0, 0, 0],
} as const satisfies Shape["trunk"];

/**
 * The shapes of the ballet figures, authored for a right working leg. The bends are
 * authored choices.
 *
 * @param turn Degrees each leg is turned out at the hip.
 * @returns The shapes by name.
 */
export function balletShapes(
  turn: number,
): Readonly<Record<"stand" | "demi" | "grand" | "releve" | "passe" | "arabesque", Shape>> {
  return {
    /** At rest in a position. */
    stand: { trunk: PROUD, both: { ...bearingLeg({ knee: 0, ankle: 0, turn }), ...LOW } },

    /** The knees open over the toes with the heels down. */
    demi: { trunk: PROUD, both: { ...bearingLeg({ knee: 62, ankle: 30, turn }), ...OPEN } },

    /** The deepest bend, the heels let go. */
    grand: { trunk: PROUD, both: { ...bearingLeg({ knee: 135, ankle: 25, heel: 35, turn }), ...OPEN } },

    /** On the balls of straight legs with the arms over the head. */
    releve: { trunk: PROUD, both: { ...bearingLeg({ knee: 0, ankle: -45, heel: 45, turn }), ...OVER } },

    /** On one leg, the other foot drawn up to the knee and the arms round before the chest. */
    passe: {
      trunk: PROUD,
      left: { ...bearingLeg({ knee: 0, ankle: -45, heel: 45, turn }), ...BEFORE },
      right: { hip: 75, spread: 45, turn, knee: 115, ankle: -45, ...BEFORE },
    },

    /**
     * The working arm ahead and the other one out, the back arched. How far the leg is up and
     * the trunk over is the figure's own choice.
     */
    arabesque: {
      trunk: { spine: [-14, 0, 0], chest: [-10, 0, 0] },
      left: { ...bearingLeg({ knee: 0, ankle: 0, turn }), shoulder: 95, elbow: 5 },
      right: { turn, ankle: -45, shoulder: 10, raise: 85, elbow: 5 },
    },
  };
}

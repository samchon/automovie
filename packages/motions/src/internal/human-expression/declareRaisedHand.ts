import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

/**
 * A hand at a place stated from its own shoulder, its palm toward the midline
 * and its fingers up, or ahead on a swept arm.
 *
 * @param place Shares of the arm's length outward, up and ahead, with `outside`
 *   in half shoulder widths. A `y` of `eye` is the eyes' height.
 */
export function declareRaisedHand(
  side: AutoMovieHumanSide,
  surface: "palm" | "fist",
  fingers: "up" | "ahead",
  place: { x: number; y: number | "eye"; z: number; outside: number },
): IAutoMovieMotionHumanEffectorGoal {
  const outward: 1 | -1 = side === "left" ? 1 : -1;
  return {
    effector: { type: "hand", side, surface },
    target: {
      type: "proportional",
      of: { type: "place", name: "shoulder", side },
      x: {
        shares: {
          upperArm: outward * place.x,
          forearm: outward * place.x,
          shoulderHalfWidth: outward * place.outside,
        },
      },
      y: {
        shares:
          place.y === "eye"
            ? { eyeHeight: 1, shoulderHeight: -1 }
            : { upperArm: place.y, forearm: place.y },
      },
      z: { shares: { upperArm: place.z, forearm: place.z } },
      facing: {
        z: fingers === "up" ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 },
        y: { x: -outward, y: 0, z: 0 },
      },
    },
    track: "live",
  };
}

import type { IMoving } from "./IMoving";

/** Read how one link moves out of a row with six numbers for each. */
export function velocityOfLink(
  velocities: ArrayLike<number>,
  link: number,
): IMoving["velocity"] {
  const at: number = 6 * link;
  return {
    linear: {
      x: velocities[at]!,
      y: velocities[at + 1]!,
      z: velocities[at + 2]!,
    },
    angular: {
      x: velocities[at + 3]!,
      y: velocities[at + 4]!,
      z: velocities[at + 5]!,
    },
  };
}

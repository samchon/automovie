import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import { ARM_SIDE } from "./ARM_SIDE";
import type { ISettling as IEaseHumanArmsSettling } from "./ISettling";

/**
 * Whether a bone is on a settling side.
 * Parameter settling: The settling hands.
 * Returns: The test.
 */
export function on(
  settling: IEaseHumanArmsSettling,
): (bone: AutoMovieHumanoidBone) => boolean {
  return (bone: AutoMovieHumanoidBone): boolean => {
    const side: AutoMovieHumanSide | undefined = ARM_SIDE[bone];
    return side !== undefined && settling.sides[side] === true;
  };
}

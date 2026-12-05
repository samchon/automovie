import type { IAutoMovieMotionStride } from "@automovie/interface";
import type { ILeggedRange } from "./ILeggedRange";

/**
 * A leg's range of motion on the ground, as the box towr's kinematic model
 * declares for each foot (ethz-adrl/towr d6c6787,
 * towr/include/towr/models/kinematic_model.h). towr gives each robot's box as
 * numbers; here it bounds the disc the leg's soft reach cuts from the ground at
 * the standing height: its centre is the sole under the leg's first joint, and
 * its fore-and-aft deviation the disc's half chord along the nominal stance's
 * side line.
 * Returns: The box, or nothing for a leg that stands beyond its soft reach.
 */
export function leggedRange(
  props: ILeggedRange,
): IAutoMovieMotionStride.IRange | undefined {
  const { joint, tip, sole, reach }: ILeggedRange = props;
  const height: number = joint.y - tip.y;
  const square: number = reach * reach - height * height;
  const side: number = joint.x - tip.x;
  if (!(square > side * side)) return undefined;
  return {
    nominal: {
      x: joint.x + (sole.x - tip.x),
      y: sole.y,
      z: joint.z + (sole.z - tip.z),
    },
    deviation: {
      x: Math.sqrt(square),
      y: 0,
      z: Math.sqrt(square - side * side),
    },
  };
}

import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { IPathBake as IBakeMotionPathPathBake } from "./bake-motion-path/IPathBake";
import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";
import { carry as bakeMotionPathCarry } from "./bake-motion-path/carry";

/**
 * The turn about the first tangent from the frame carried once around to the
 * first frame, degrees, which Godot's loop spreads along the length.
 */
export function closingTwist(bake: IBakeMotionPathPathBake): number {
  const first: IBakeMotionPathPathLeaf = bake.leaves[0]!;
  const last: IBakeMotionPathPathLeaf = bake.leaves[bake.leaves.length - 1]!;
  const end: IAutoMovieVector3 = bake.cubics[last.segment]!.tangent(last.high);
  const around: IAutoMovieQuaternion = bakeMotionPathCarry(
    bakeMotionPathCarry(last.frame, last.tangent, end),
    end,
    first.tangent,
  );
  const left: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.inverse(around),
    first.frame,
  );
  // A quaternion and its negative are one turn, and a loop can return either. The
  // one with a positive scalar is the turn of at most half a circle.
  const sign: number = left.w < 0 ? -1 : 1;
  return (
    (2 * Math.atan2(sign * left.z, sign * left.w)) /
    AutoMovieCoreQuaternion.DEG2RAD
  );
}

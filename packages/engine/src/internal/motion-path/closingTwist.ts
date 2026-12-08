import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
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
  const left: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(around),
    first.frame,
  );
  return (
    (2 * Math.atan2(left.z, left.w)) / AutoMovieEngineQuaternion.DEG2RAD
  );
}

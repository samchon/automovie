import type {
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieSolvedChainPlant,
  IAutoMovieTwoBoneArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsChains } from "../../motion/chain/AutoMovieGeometryKinematicsChains";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { preparePlantAngles } from "./preparePlantAngles";

/**
 * Prepare a two-bone chain's clinical reading, which solves one prepared target
 * for a bend normal. Return null when analytic articulation is unavailable; otherwise decompose
 * upper and lower rotations through the same prepared clinical domains used by
 * residual FK. An optional rig context must belong to these exact unchanged
 * axes, rest frames, skeleton and source preparation; it shares basis
 * admission, not a solve. The target must be the actual
 * `prepareTwoBoneChainArticulation` source's target reader for these exact
 * unchanged resolved frames and point, null where it has none; it shares
 * completed geometric preparation, never a candidate articulation.
 */
export function plantingPrepareSolvePreparedChainPlant(
  props: Pick<
    IAutoMovieSolvePreparedChainPlantProps,
    "prepared" | "jointAxes" | "restFrames"
  >,
  rig: (AutoMovieGeometryMotionKinematics.IHingedChainFitRig) | undefined,
): (
  target: AutoMovieGeometryKinematicsChains.ITwoBonePreparedTarget | null,
  bendNormal?: IAutoMovieVector3,
) => IAutoMovieSolvedChainPlant | null {
  const { chain, hinge, upperDomain, lowerDomain } = props.prepared;
  const upperAngles: ReturnType<typeof preparePlantAngles> =
    preparePlantAngles(props, rig, chain.upper, upperDomain);
  const lowerAngles: ReturnType<typeof preparePlantAngles> =
    preparePlantAngles(props, rig, chain.lower, lowerDomain);
  return (
    target: AutoMovieGeometryKinematicsChains.ITwoBonePreparedTarget | null,
    bendNormal?: IAutoMovieVector3,
  ): IAutoMovieSolvedChainPlant | null => {
    if (target === null) return null;
    const articulation: IAutoMovieTwoBoneArticulation =
      target.solve(bendNormal);
    return {
      hinge,
      upper: { bone: chain.upper, ...upperAngles(articulation.upper) },
      lower: { bone: chain.lower, ...lowerAngles(articulation.lower) },
    };
  };
}

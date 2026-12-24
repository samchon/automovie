import type {
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import type { IProps } from "./IProps";
import { isDescendant as resolveChainEffectorBaseRotationIsDescendant } from "./isDescendant";
import { prepareFromPrepared } from "./prepareFromPrepared";

/**
 * A reader of the fixed mid-to-effector rotation of a supported descendant chain
 * from two already resolved frames. An unsupported chain keeps the legacy
 * effector-own rest rotation, or identity when its bone is missing. The
 * preceding FK must have admitted all authored records in order and resolved
 * the actual lower/end frames, even when its outputs were demanded; its last
 * effector articulation is removed on the right, retaining every intermediate
 * rest transform and articulation. Topology must belong to the unchanged
 * skeleton, as it does for the preceding FK.
 */
export function prepareResolveChainEffectorBaseRotation(
  props: IProps & Pick<IAutoMovieFitChainToTargetProps, "topology">,
): (
  pose: IAutoMoviePose,
  lower: IAutoMovieChainBone,
  end: IAutoMovieChainBone,
) => IAutoMovieQuaternion {
  const { chain, topology }: IProps &
    Pick<IAutoMovieFitChainToTargetProps, "topology"> = props;
  if (
    !topology.reachableBones.includes(chain.upper) ||
    !topology.reachableBones.includes(chain.lower) ||
    !topology.reachableBones.includes(chain.effector) ||
    !resolveChainEffectorBaseRotationIsDescendant(
      topology,
      chain.upper,
      chain.lower,
    ) ||
    !resolveChainEffectorBaseRotationIsDescendant(
      topology,
      chain.lower,
      chain.effector,
    )
  ) {
    const rest: IAutoMovieQuaternion =
      props.skeleton.bones.find(
        (bone: IAutoMovieBone): boolean => bone.bone === chain.effector,
      )?.rest.rotation ?? AutoMovieGeometryQuaternion.identity();
    return (): IAutoMovieQuaternion => rest;
  }
  return prepareFromPrepared(props);
}

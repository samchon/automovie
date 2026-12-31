import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
} from "@automovie/interface";

import type { IHumanPlacedRig } from "./IHumanPlacedRig";

/** The rig of a skin, ready for the poses at which its shapes are made. */
export interface IHumanSkinPoser {
  /** The rig itself. Every weight of a shape is read through it. */
  readonly poser: AutoMovieGeometryRigPoseOperations.IRigPoser;

  /** The places of its links at rest, where the skin is bound. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** Place the rig with the root at rest. */
  readonly place: (
    values: readonly IAutoMovieRigPose.IValue[],
  ) => IHumanPlacedRig;
}

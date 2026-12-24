import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";

/**
 * One bone's placement in the frame of the person.
 *
 * The position is in metres with +X to the anatomical left, +Y up and +Z ahead.
 * The rotation maps the bind geometry into this placement.
 */
export interface IAutoMovieHumanBonePlacement extends IAutoMovieRigidTransform {
  /** Bone id. */
  bone: string;
}

import type { IAutoMovieRigidTransform } from "@automovie/interface";

/*
 * The poses with every joint's child composed from its parent's pose by its
 * relative rotation in the source.
 */
export type IPhysicalSwingReferenceCompose = (
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  source: Readonly<Record<string, IAutoMovieRigidTransform>>,
) => Record<string, IAutoMovieRigidTransform>;

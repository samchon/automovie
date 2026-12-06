import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A joint and its relative-rotation reader. */
export interface IPhysicalTrackingSampleJoint {
  id: string;
  relative: (
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => IAutoMovieRigidTransform["rotation"];
}

import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The geodesic angle between one joint's rotations in two pose records. */
export type PhysicalSupportFitAngle = (
  first: Readonly<Record<string, IAutoMovieRigidTransform>>,
  second: Readonly<Record<string, IAutoMovieRigidTransform>>,
) => number;

import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A body of convex solids that is asked for how deep it stands in another one of the same preparation. */
export interface IStandingBody {
  /** Greatest distance of a point of it from the origin of its frame, metres. */
  readonly reach: number;

  /** How deep it stands in the other body, metres; 0 where they are apart. */
  depth(
    at: IAutoMovieRigidTransform,
    other: IStandingBody,
    stands: IAutoMovieRigidTransform,
  ): number;
}

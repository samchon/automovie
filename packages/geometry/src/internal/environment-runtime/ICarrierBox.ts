import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A box that is asked for how deep it stands in another one of the same preparation. */
export interface ICarrierBox {
  /** Greatest distance of a corner from the origin of its frame, metres. */
  readonly reach: number;

  /** How deep it stands in the other box, metres; 0 where they are apart. */
  depth(at: IAutoMovieRigidTransform, other: ICarrierBox, stands: IAutoMovieRigidTransform): number;
}

import type { IAutoMovieRigidTransform } from "@automovie/interface";

/* A site or an effector on its link, by the link's place. */
export interface IPlacedPart<Id extends string> {
  id: Id;
  at: number;
  compose: (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
}

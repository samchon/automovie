import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** An authored support surface and its displayed site reader. */
export interface ISurfaceSite {
  item: IAutoMovieAffordance;
  read: ((t: number) => IAutoMovieRigidTransform) | undefined;
}

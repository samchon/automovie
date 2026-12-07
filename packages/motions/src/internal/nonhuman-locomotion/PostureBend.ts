import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export type PostureBend = (
  carrier: IAutoMovieRigidTransform,
  weight: number,
) => IAutoMovieVector3 | undefined;

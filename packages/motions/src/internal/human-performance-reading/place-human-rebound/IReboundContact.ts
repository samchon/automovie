import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IReboundContact {
  subject: string;
  from: number;
  to: number;
  shown: IAutoMovieRigidTransform;
}

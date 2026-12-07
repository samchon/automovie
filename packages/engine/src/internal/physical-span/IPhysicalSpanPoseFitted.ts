import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IPhysicalSpanPoseFitted {
  targets: Record<string, IAutoMovieRigidTransform>;
}

import type { IAutoMovieResolvedCamera } from "@automovie/interface";

export interface IFrustumCornersProps {
  camera: IAutoMovieResolvedCamera;
  near: number;
  far: number;
  halfY: number;
}

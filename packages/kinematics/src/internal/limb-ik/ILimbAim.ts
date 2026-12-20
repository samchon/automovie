import type { IAutoMovieQuaternion } from "@automovie/interface";

export interface ILimbAim {
  readonly success: true;
  readonly rotation: IAutoMovieQuaternion;
  readonly rayDistance: number;
  readonly positionError: number;
}

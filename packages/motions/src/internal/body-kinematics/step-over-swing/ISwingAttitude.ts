import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The ankle attitude and the extension of the articulated toe. */
export interface ISwingAttitude {
  rotation: IAutoMovieQuaternion;
  pitch: number;
  extension: number;
}

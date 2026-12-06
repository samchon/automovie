import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

export const DOWNWARD: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);

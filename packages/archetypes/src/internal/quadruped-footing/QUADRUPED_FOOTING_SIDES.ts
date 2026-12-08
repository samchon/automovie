import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Turns that bring world -X, +X, -Z and +Z to world down, so a part's lowest
 * surface in each gives its horizontal extent.
 */
export const QUADRUPED_FOOTING_SIDES: readonly IAutoMovieTransform[] = [
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
].map((rotation: IAutoMovieQuaternion): IAutoMovieTransform => ({
  rotation,
  translation: { x: 0, y: 0, z: 0 },
  scale: AutoMovieArchetypeFrame.UNIT,
}));

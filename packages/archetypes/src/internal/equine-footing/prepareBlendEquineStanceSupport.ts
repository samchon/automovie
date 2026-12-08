import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Prepare the blend between two trunk motions: the translation along the
 * straight line, the rotation along the shorter arc. Equal rotations are kept
 * as they are.
 * @param from The motion at share 0.
 * @param to The motion at share 1.
 * @returns The motion at the current blend share.
 */
export function prepareBlendEquineStanceSupport(
  from: AutoMovieArchetypeFrame.IMotion,
  to: AutoMovieArchetypeFrame.IMotion,
): (share: number) => AutoMovieArchetypeFrame.IMotion {
  const translation: (share: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.translation, to.translation);
  const a: IAutoMovieQuaternion = from.rotation;
  const b: IAutoMovieQuaternion = to.rotation;
  const rotation: (share: number) => IAutoMovieQuaternion =
    a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w
      ? (): IAutoMovieQuaternion => b
      : AutoMovieEngineQuaternion.prepareSlerp(a, b);
  return (share: number): AutoMovieArchetypeFrame.IMotion => ({
    rotation: rotation(share),
    translation: translation(share),
  });
}

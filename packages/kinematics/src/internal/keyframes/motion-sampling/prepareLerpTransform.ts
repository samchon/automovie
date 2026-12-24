import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY_TRANSFORM } from "./IDENTITY_TRANSFORM";

const prepareSlerp = AutoMovieGeometryQuaternion.prepareSlerp;
const prepareLerp = AutoMovieGeometryVector3.prepareLerp;

/**
 * Prepare the blend of two transforms; `null` is the identity, kept only when
 * both sides are null.
 */
export function prepareLerpTransform(
  a: IAutoMovieTransform | null,
  b: IAutoMovieTransform | null,
): (u: number) => IAutoMovieTransform | null {
  if (a === null && b === null) return (): null => null;
  const from: IAutoMovieTransform = a ?? IDENTITY_TRANSFORM;
  const to: IAutoMovieTransform = b ?? IDENTITY_TRANSFORM;
  const translation: (u: number) => IAutoMovieVector3 = prepareLerp(
    from.translation,
    to.translation,
  );
  const rotation: (u: number) => IAutoMovieQuaternion = prepareSlerp(
    from.rotation,
    to.rotation,
  );
  const scale: (u: number) => IAutoMovieVector3 = prepareLerp(
    from.scale,
    to.scale,
  );
  return (u: number): IAutoMovieTransform => ({
    translation: translation(u),
    rotation: rotation(u),
    scale: scale(u),
  });
}

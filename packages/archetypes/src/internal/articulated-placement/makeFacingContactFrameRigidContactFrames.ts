import {
  AutoMovieEngineGeometry,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieSweepFrame,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Align +Y with the normal and +X with the projected guide, choosing a perpendicular guide when omitted.
 */
export function makeFacingContactFrameRigidContactFrames(
  unitScale: IAutoMovieVector3,
  at: IAutoMovieVector3,
  out: IAutoMovieVector3,
  along?: IAutoMovieVector3,
): IAutoMovieTransform {
  const hint: IAutoMovieVector3 =
    along ??
    (Math.abs(AutoMovieEngineVector3.normalize(out).x) > 0.9
      ? { x: 0, y: 0, z: 1 }
      : { x: 1, y: 0, z: 0 });
  const basis: IAutoMovieSweepFrame =
    AutoMovieEngineGeometry.normalizeSurfaceFrame({
      origin: at,
      forward: hint,
      normal: out,
    });

  // Archetype +Y is the normal, so the surface side points along -Z.
  return {
    translation: basis.origin,
    rotation: AutoMovieEngineMath.quaternionFromBasis(
      basis.x,
      basis.normal,
      AutoMovieEngineVector3.scale(basis.y, -1),
    ),
    scale: { ...unitScale },
  };
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFilmOptics,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareShotEasing } from "../camera/prepareShotEasing";
import type { IResolveFilmLensInput } from "./IResolveFilmLensInput";

/**
 * Resolve a directorial camera intent into lens depth-of-field parameters at
 * one shot second, returning null when the intent omits fNumber/focus, the
 * target lies on or behind the camera plane or the pull's easing is invalid.
 */
export function resolveFilmLens(
  input: IResolveFilmLensInput,
): IAutoMovieFilmOptics.ILens | null {
  const { intent, cameraPosition, cameraForward, shotSecond } = input;
  if (intent.fNumber === undefined || intent.focus === null) return null;
  let target: IAutoMovieVector3 = intent.focus;
  if (intent.focusPull !== undefined) {
    const { start, end, to, easing } = intent.focusPull;
    const ease: ReturnType<typeof prepareShotEasing> = prepareShotEasing(
      easing,
    );
    if (!ease) return null;
    if (shotSecond >= end) target = to;
    else if (shotSecond > start) {
      // The camera's depth of a blended point is the blend of both depths. A
      // focus that follows a moving mark is a track of `IAutoMovieShotFocus`.
      const u: number = ease((shotSecond - start) / (end - start));
      target = {
        x: intent.focus.x + (to.x - intent.focus.x) * u,
        y: intent.focus.y + (to.y - intent.focus.y) * u,
        z: intent.focus.z + (to.z - intent.focus.z) * u,
      };
    }
  }
  const length: number = AutoMovieGeometryMath.hypot(
    cameraForward.x,
    cameraForward.y,
    cameraForward.z,
  );
  if (length === 0) return null;
  const focusDistance: number =
    ((target.x - cameraPosition.x) * cameraForward.x +
      (target.y - cameraPosition.y) * cameraForward.y +
      (target.z - cameraPosition.z) * cameraForward.z) /
    length;
  // Reject focus distance that overflows or lies on/behind the camera plane.
  if (focusDistance > 0 && focusDistance < Infinity && intent.fNumber > 0)
    return { fNumber: intent.fNumber, focusDistance };
  return null;
}

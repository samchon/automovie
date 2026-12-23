import type {
  IAutoMovieFilmOptics,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IResolveFilmLensInput } from "./IResolveFilmLensInput";

/**
 * Resolve a directorial camera intent into lens depth-of-field parameters at
 * one shot second, returning null when the intent omits fNumber/focus or the
 * target lies on or behind the camera plane.
 */
export function resolveFilmLens(
  input: IResolveFilmLensInput,
): IAutoMovieFilmOptics.ILens | null {
  const { intent, cameraPosition, cameraForward, shotSecond } = input;
  if (intent.fNumber === undefined || intent.focus === null) return null;
  let target: IAutoMovieVector3 = intent.focus;
  if (intent.focusPull !== undefined) {
    const { start, end, to } = intent.focusPull;
    if (shotSecond >= end) target = to;
    else if (shotSecond > start) {
      // @todo `IAutoMovieCameraFocusPull` names one fixed point. Once focus is a
      // track whose keys are distances or features of an object, both keys are
      // measured as depths here, blended with their easing, and follow it.
      const u: number = (shotSecond - start) / (end - start);
      target = {
        x: intent.focus.x + (to.x - intent.focus.x) * u,
        y: intent.focus.y + (to.y - intent.focus.y) * u,
        z: intent.focus.z + (to.z - intent.focus.z) * u,
      };
    }
  }
  const length: number = Math.hypot(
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

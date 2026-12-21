import type {
  IAutoMovieCameraIntent,
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Input for resolving camera lens depth-of-field parameters at one shot second. */
export interface IResolveFilmLensInput {
  /** Directorial camera intent carrying fNumber, focus, and optional focusPull. */
  readonly intent: Pick<
    IAutoMovieCameraIntent,
    "focus" | "focusPull" | "fNumber"
  >;
  /** World camera position in metres at the sampled instant. */
  readonly cameraPosition: IAutoMovieVector3;
  /** World camera forward direction vector at the sampled instant (need not be pre-normalized). */
  readonly cameraForward: IAutoMovieVector3;
  /** Shot-local time in seconds. */
  readonly shotSecond: number;
}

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
  if (
    focusDistance > 0 &&
    focusDistance < Infinity &&
    intent.fNumber > 0 &&
    intent.fNumber < Infinity
  )
    return { fNumber: intent.fNumber, focusDistance };
  return null;
}

/** Project a compiled film view's solved focus and aperture onto IAutoMovieFilmOptics.ILens. */
export function filmLensFromView(
  view: Pick<IAutoMovieFilmView, "focus" | "settings">,
): IAutoMovieFilmOptics.ILens {
  return {
    fNumber: view.settings.aperture,
    focusDistance: view.focus,
  };
}

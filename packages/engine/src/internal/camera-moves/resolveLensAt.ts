import type {
  IAutoMovieCameraIntent,
  IAutoMovieFilmOptics,
  IAutoMovieResolveLensAt,
  IAutoMovieVector3,
} from "@automovie/interface";
import { normalize } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";


export function resolveLensAt(
  props: IAutoMovieResolveLensAt.IProps,
): IAutoMovieFilmOptics.ILens | null {
  let active: IAutoMovieCameraIntent | null = null;
  for (const intent of props.intents)
    if (
      intent.start <= props.time &&
      (active === null || intent.start > active.start)
    )
      active = intent;
  if (active === null || active.fNumber === undefined || active.focus === null)
    return null;

  const forward: IAutoMovieVector3 = normalize(
    props.forward,
  );
  function depth(mark: IAutoMovieVector3): number {
    return dot(
      subtract(mark, props.position),
      forward,
    );
  }
  const near: number = depth(active.focus);
  const pull: IAutoMovieCameraIntent["focusPull"] = active.focusPull;
  let focusDistance: number = near;
  if (pull !== undefined && props.time > pull.start) {
    const u: number = Math.min(
      1,
      (props.time - pull.start) / (pull.end - pull.start),
    );
    focusDistance = near + (depth(pull.to) - near) * u * u * (3 - 2 * u);
  }
  return focusDistance > 0 ? { fNumber: active.fNumber, focusDistance } : null;
}

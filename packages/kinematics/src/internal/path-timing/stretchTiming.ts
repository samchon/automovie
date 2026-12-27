import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { stretchCurve } from "./stretchCurve";

/** The least timing of a way that scales, played slower so that it lasts so many seconds. */
export function stretchTiming(
  timing: AutoMovieKinematicsPathTiming.ITiming,
  duration: number,
): AutoMovieKinematicsPathTiming.ITiming {
  const { progress, scalar }: AutoMovieKinematicsPathTiming.ITiming = timing;
  const factor: number = duration / timing.duration;
  const slow = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve => stretchCurve(
    curve,
    factor,
  );
  return {
    ...timing,
    duration,
    progress: slow(progress),
    ...(scalar && { scalar: { ...scalar, curve: slow(scalar.curve) } }),
  };
}

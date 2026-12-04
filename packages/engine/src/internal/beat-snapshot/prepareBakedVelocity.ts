import {
  IAutoMovieVector3,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineVelocityDt } from "../../film/AutoMovieEngineVelocityDt";
import { ZERO } from "../../film/internal/ZERO";
import { vectorOf } from "./vectorOf";

/*
 * Prepare the trailing world velocity of the baked object-authority sequence,
 * differenced over the last AutoMovieEngineVelocityDt without crossing the
 * actor's performance start. Each end reads shot-clock translation authority.
 * Zero before or at that start, or when the earlier end has no translation
 * sample because authority has only just begun. `now` holds the channels at
 * `t`; `before` samples them at the earlier end.
 */
export function prepareBakedVelocity(
  keys: readonly string[],
  node: string,
): (
  now: readonly (IAutoMovieSampledChannel | undefined)[],
  before: (t: number) => readonly (IAutoMovieSampledChannel | undefined)[],
  t: number,
  start: number,
) => IAutoMovieVector3 {
  const place: number = keys.indexOf(
    AutoMovieEngineResolve.channelKey({
      kind: "node",
      node,
      path: "translation",
    }),
  );
  return (
    now: readonly (IAutoMovieSampledChannel | undefined)[],
    before: (t: number) => readonly (IAutoMovieSampledChannel | undefined)[],
    t: number,
    start: number,
  ): IAutoMovieVector3 => {
    if (t <= start) return ZERO;
    const t0: number = Math.max(start, t - AutoMovieEngineVelocityDt);
    const p1: IAutoMovieSampledChannel | undefined = now[place];
    const p0: IAutoMovieSampledChannel | undefined = before(t0)[place];
    if (p1 === undefined || p0 === undefined) return ZERO;
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(vectorOf(p1.value), vectorOf(p0.value)),
      1 / (t - t0),
    );
  };
}

import type { IAutoMovieSampledChannel } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineVelocityDt } from "../AutoMovieEngineVelocityDt";
import { vectorOf } from "./vectorOf";
import { ZERO } from "./ZERO";

/*
 * Trailing world velocity of the baked object-authority sequence at `t`,
 * differenced over the last AutoMovieEngineVelocityDt without crossing the actor's
 * performance start. Each end reads shot-clock translation authority. Zero
 * before or at that start, or when the earlier end has no translation sample
 * because authority has only just begun.
 */
export function bakedVelocity(
  channelsAt: (time: number) => ReadonlyMap<string, IAutoMovieSampledChannel>,
  node: string,
  t: number,
  start: number,
): IAutoMovieVector3 {
  if (t <= start) return ZERO;
  const key: string = AutoMovieEngineResolve.channelKey({ kind: "node", node, path: "translation" });
  const t0: number = Math.max(start, t - AutoMovieEngineVelocityDt);
  const p1: IAutoMovieSampledChannel | undefined = channelsAt(t).get(key);
  const p0: IAutoMovieSampledChannel | undefined = channelsAt(t0).get(key);
  if (p1 === undefined || p0 === undefined) return ZERO;
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(vectorOf(p1.value), vectorOf(p0.value)),
    1 / (t - t0),
  );
}

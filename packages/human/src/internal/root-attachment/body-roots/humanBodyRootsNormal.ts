import {
  AutoMovieEngineLoftChain,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyStripSurface } from "../../body-anatomy/body-strip/humanBodyStripSurface";
import { HumanBodyRootsH } from "./HumanBodyRootsH";

/**
 * Unit outward surface normal of a chain at a chart point: away from its axis.
 */
export function humanBodyRootsNormal(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  const above = humanBodyStripSurface(chain, s + HumanBodyRootsH, t);
  if (!above.success) return above;
  const below = humanBodyStripSurface(chain, s - HumanBodyRootsH, t);
  if (!below.success) return below;
  const after = humanBodyStripSurface(chain, s, t + 1e-3);
  if (!after.success) return after;
  const before = humanBodyStripSurface(chain, s, t - 1e-3);
  if (!before.success) return before;
  const sampled = humanBodyStripSurface(chain, s, t);
  if (!sampled.success) return sampled;
  const ds: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    above.value,
    below.value,
  );
  const dt: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    after.value,
    before.value,
  );
  const n: AutoMovieVector3Tuple = [
    dt[1] * ds[2] - dt[2] * ds[1],
    dt[2] * ds[0] - dt[0] * ds[2],
    dt[0] * ds[1] - dt[1] * ds[0],
  ];
  const l: number = Math.hypot(...n) || 1;
  const p = sampled.value;
  const y0: number = chain.layers[0]!.y;
  const y1: number = chain.layers[chain.layers.length - 1]!.y;
  const c: AutoMovieVector3Tuple = AutoMovieEngineLoftChain.axis(
    chain,
    Math.min(y1, Math.max(y0, s)),
  );
  const sign: number =
    (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] + (p[2] - c[2]) * n[2] < 0
      ? -1
      : 1;
  return {
    success: true,
    value: [(sign * n[0]) / l, (sign * n[1]) / l, (sign * n[2]) / l],
  };
}

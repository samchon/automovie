import {
  AutoMovieEngineLoftChain,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanBodyStripSurface } from "../../body-anatomy/body-strip/humanBodyStripSurface";
import { HumanBodyRootsH } from "./HumanBodyRootsH";

/**
 * Unit outward surface normal of a chain at a chart point: away from its axis.
 */
export function humanBodyRootsNormal(chain: IAutoMovieLoftChain, s: number, t: number): AutoMovieVector3Tuple {
  const ds: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    humanBodyStripSurface(chain, s + HumanBodyRootsH, t),
    humanBodyStripSurface(chain, s - HumanBodyRootsH, t),
  );
  const dt: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    humanBodyStripSurface(chain, s, t + 1e-3),
    humanBodyStripSurface(chain, s, t - 1e-3),
  );
  const n: AutoMovieVector3Tuple = [
    dt[1] * ds[2] - dt[2] * ds[1],
    dt[2] * ds[0] - dt[0] * ds[2],
    dt[0] * ds[1] - dt[1] * ds[0],
  ];
  const l: number = Math.hypot(...n) || 1;
  const p: AutoMovieVector3Tuple = humanBodyStripSurface(chain, s, t);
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
  return [(sign * n[0]) / l, (sign * n[1]) / l, (sign * n[2]) / l];
}

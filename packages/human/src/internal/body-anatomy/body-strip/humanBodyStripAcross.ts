import {
  AutoMovieEngineLoftJet,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyStrip,
  IAutoMovieLoftChain,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
} from "@automovie/interface";

import { HumanBodyStripH } from "./HumanBodyStripH";
import { humanBodyStripArc } from "./humanBodyStripArc";
import { humanBodyStripClamp } from "./humanBodyStripClamp";
import { humanBodyStripSurface } from "./humanBodyStripSurface";

/**
 * First and second derivatives of a chain along the chart direction
 * `(dt, ds)` (phase, station) at a chart point, by arc length: from its
 * jet where the chain carries one, otherwise from differences of its
 * points over about {@link H} mm.
 */
export function humanBodyStripAcross(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
  dt: number,
  ds: number,
  prepared?: IAutoMovieLoftSurfaceJet | null,
): IAutoMovieResult<IAutoMovieHumanBodyStrip.IAcross, IAutoMovieGeometryError, null> {
  const sampled: IAutoMovieResult<IAutoMovieLoftSurfaceJet | null, IAutoMovieGeometryError, null> =
    prepared === undefined
      ? humanBodyStripJet(chain, s, t)
      : { success: true, value: prepared };
  if (!sampled.success) return sampled;
  const j = sampled.value;
  if (j !== null) {
    const value = humanBodyStripArc(
      AutoMovieEngineSolidVector.sum(
        AutoMovieEngineSolidVector.scale(j.s, ds),
        AutoMovieEngineSolidVector.scale(j.t, dt),
      ),
      AutoMovieEngineSolidVector.sum(
        AutoMovieEngineSolidVector.scale(j.ss, ds * ds),
        AutoMovieEngineSolidVector.scale(j.st, 2 * ds * dt),
        AutoMovieEngineSolidVector.scale(j.tt, dt * dt),
      ),
    );
    return { success: true, value };
  }
  const offset = humanBodyStripSurface(chain, s + ds * 1e-4, t + dt * 1e-4);
  if (!offset.success) return offset;
  const centre = humanBodyStripSurface(chain, s, t);
  if (!centre.success) return centre;
  const probe: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sum(
    offset.value,
    AutoMovieEngineSolidVector.scale(centre.value, -1),
  );
  const step: number = HumanBodyStripH / (Math.hypot(...probe) / 1e-4 || 1);
  function q(e: number): ReturnType<typeof humanBodyStripSurface> {
    return humanBodyStripSurface(chain, s + ds * step * e, t + dt * step * e);
  }
  const before = q(-1);
  if (!before.success) return before;
  const after = q(1);
  if (!after.success) return after;
  const p = after.value;
  const c = centre.value;
  const m = before.value;
  const value = humanBodyStripArc(
    AutoMovieEngineSolidVector.scale(
      AutoMovieEngineSolidVector.sum(p, AutoMovieEngineSolidVector.scale(m, -1)),
      1 / (2 * HumanBodyStripH),
    ),
    AutoMovieEngineSolidVector.scale(
      AutoMovieEngineSolidVector.sum(
        p,
        AutoMovieEngineSolidVector.scale(c, -2),
        m,
      ),
      1 / (HumanBodyStripH * HumanBodyStripH),
    ),
  );
  return { success: true, value };
}

/** Read a supported analytic jet. A legacy chain uses its sampled surface. */
export function humanBodyStripJet(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieResult<IAutoMovieLoftSurfaceJet | null, IAutoMovieGeometryError, null> {
  return AutoMovieEngineLoftJet.carries(chain)
    ? AutoMovieEngineLoftJet.at(chain, humanBodyStripClamp(chain, s), t)
    : { success: true, value: null };
}

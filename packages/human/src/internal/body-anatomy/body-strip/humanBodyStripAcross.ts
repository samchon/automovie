import {
  AutoMovieEngineLoftJet,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyStrip,
  IAutoMovieLoftChain,
  IAutoMovieLoftSurfaceJet,
} from "@automovie/interface";

import { humanSeamArc } from "../../seam/seam/humanSeamArc";
import { HumanBodyStripH } from "./HumanBodyStripH";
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
): IAutoMovieHumanBodyStrip.AcrossResult {
  if (AutoMovieEngineLoftJet.carries(chain)) {
    const j: IAutoMovieLoftSurfaceJet = AutoMovieEngineLoftJet.at(
      chain,
      humanBodyStripClamp(chain, s),
      t,
    );
    return humanSeamArc(
      AutoMovieEngineSolidVector.sum(
        AutoMovieEngineSolidVector.scale(j.s, ds),
        AutoMovieEngineSolidVector.scale(j.t, dt),
      ),
      AutoMovieEngineSolidVector.sum(
        AutoMovieEngineSolidVector.scale(j.ss, ds * ds),
        AutoMovieEngineSolidVector.scale(j.st, 2 * ds * dt),
        AutoMovieEngineSolidVector.scale(j.tt, dt * dt),
      ),
    ) as IAutoMovieHumanBodyStrip.AcrossResult;
  }
  const probe: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sum(
    humanBodyStripSurface(chain, s + ds * 1e-4, t + dt * 1e-4),
    AutoMovieEngineSolidVector.scale(humanBodyStripSurface(chain, s, t), -1),
  );
  const step: number = HumanBodyStripH / (Math.hypot(...probe) / 1e-4 || 1);
  function q(e: number): AutoMovieVector3Tuple {
    return humanBodyStripSurface(chain, s + ds * step * e, t + dt * step * e);
  }
  const m: AutoMovieVector3Tuple = q(-1);
  const c: AutoMovieVector3Tuple = q(0);
  const p: AutoMovieVector3Tuple = q(1);
  return humanSeamArc(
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
  ) as IAutoMovieHumanBodyStrip.AcrossResult;
}

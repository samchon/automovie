import { AutoMovieEngineLoftJet } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyStrip, IAutoMovieLoftChain, IAutoMovieLoftSurfaceJet } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

import { surface } from "./surface";
import { H } from "./H";
import { clamp } from "./clamp";
import { add } from "./add";
import { scale } from "./scale";

export function across(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
  dt: number,
  ds: number,
): IAutoMovieHumanBodyStrip.AcrossResult {
  if (AutoMovieEngineLoftJet.carries(chain)) {
    const j: IAutoMovieLoftSurfaceJet = AutoMovieEngineLoftJet.at(
      chain,
      clamp(chain, s),
      t,
    );
    return AutoMovieHumanSeam.arc(
      add(scale(j.s, ds), scale(j.t, dt)),
      add(
        scale(j.ss, ds * ds),
        scale(j.st, 2 * ds * dt),
        scale(j.tt, dt * dt),
      ),
    ) as IAutoMovieHumanBodyStrip.AcrossResult;
  }
  const probe: AutoMovieVector3Tuple = add(
    surface(chain, s + ds * 1e-4, t + dt * 1e-4),
    scale(surface(chain, s, t), -1),
  );
  const step: number = H / (Math.hypot(...probe) / 1e-4 || 1);
  function q(e: number): AutoMovieVector3Tuple {
    return surface(chain, s + ds * step * e, t + dt * step * e);
  }
  const m: AutoMovieVector3Tuple = q(-1);
  const c: AutoMovieVector3Tuple = q(0);
  const p: AutoMovieVector3Tuple = q(1);
  return AutoMovieHumanSeam.arc(
    scale(add(p, scale(m, -1)), 1 / (2 * H)),
    scale(add(p, scale(c, -2), m), 1 / (H * H)),
  ) as IAutoMovieHumanBodyStrip.AcrossResult;
}

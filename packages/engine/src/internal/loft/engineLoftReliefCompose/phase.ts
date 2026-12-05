import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieEngineLoftRelief } from "../../../geometry/AutoMovieEngineLoftRelief";
import type { AutoMovieEngineLoftReliefCompose } from "../../../geometry/AutoMovieEngineLoftReliefCompose";

import { admitPole } from "./admitPole";

type IPhaseValue = AutoMovieEngineLoftReliefCompose.IPhaseValue;

/** Add every relief's displacement to a phase reading in place. */
export function phase(
  value: IPhaseValue,
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
  t: number,
  collapsed: boolean = false,
): void {
  for (const relief of reliefs) {
    const h: [number, number, number] = AutoMovieEngineLoftRelief.height(
      relief,
      s,
      t,
    );
    admitPole(h, collapsed);
    // A direction field turns with the phase by its own net's phase derivative (`AutoMovieEngineLoftRelief.bearing`).
    const [e, e1]: AutoMovieVector3Tuple[] =
      relief.bearing === undefined
        ? AutoMovieEngineLoftRelief.direction(relief, t)
        : (([p, , q]: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => [
            p!,
            q!,
          ])(AutoMovieEngineLoftRelief.bearing(relief, s, t));
    for (let k: number = 0; k < 3; k++) {
      value.p[k]! += h[0] * e[k]!;
      value.t[k]! += h[2] * e[k]! + h[0] * e1[k]!;
    }
  }
}

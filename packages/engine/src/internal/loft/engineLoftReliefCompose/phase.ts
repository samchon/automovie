import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief, IAutoMovieLoftSurfaceJet } from "@automovie/interface";
import { bearing } from "../engineLoftRelief/bearing";
import { direction } from "../engineLoftRelief/direction";
import { height } from "../engineLoftRelief/height";

import { admitPole } from "./admitPole";


/** Add every relief's displacement to a phase reading in place. */
export function phase(
  value: Pick<IAutoMovieLoftSurfaceJet, "p" | "t">,
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
  t: number,
  collapsed: boolean = false,
): void {
  for (const relief of reliefs) {
    const h: [number, number, number] = height(
      relief,
      s,
      t,
    );
    admitPole(h, collapsed);
    // A direction field turns with the phase by its own net's phase derivative (`bearing`).
    const [e, e1]: AutoMovieVector3Tuple[] =
      relief.bearing === undefined
        ? direction(relief, t)
        : (([p, , q]: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => [
            p!,
            q!,
          ])(bearing(relief, s, t));
    for (let k: number = 0; k < 3; k++) {
      value.p[k]! += h[0] * e[k]!;
      value.t[k]! += h[2] * e[k]! + h[0] * e1[k]!;
    }
  }
}

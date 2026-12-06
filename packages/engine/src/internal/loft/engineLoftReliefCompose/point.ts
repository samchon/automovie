import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";
import { along } from "../engineLoftRelief/along";
import { height } from "../engineLoftRelief/height";

import { admitPole } from "./admitPole";

/** Add every relief's displacement to a point in place. */
export function point(
  p: AutoMovieVector3Tuple,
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
    const d: number = h[0];
    if (d === 0) continue;
    const e: AutoMovieVector3Tuple = along(
      relief,
      s,
      t,
    );
    for (let k: number = 0; k < 3; k++) p[k]! += d * e[k]!;
  }
}

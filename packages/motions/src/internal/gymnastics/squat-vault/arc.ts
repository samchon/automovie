import { AutoMovieEngineGravity } from "@automovie/engine";

import type { IArc as ISquatVaultArc } from "./IArc";

/**
 * The least-speed ballistic arc that rises `h` over a run `d`: its speed
 * squared is `g (h + sqrt(h² + d²))` and its angle's tangent `(h + sqrt(h² +
 * d²)) / d`.
 * Parameter h: The rise, metres.
 * Parameter d: The level run, metres.
 * Returns: The arc.
 */
export function arc(h: number, d: number): ISquatVaultArc {
  const lift: number = h + Math.sqrt(h * h + d * d);
  const launch: number = Math.sqrt(AutoMovieEngineGravity.STANDARD * lift);
  const angle: number = Math.atan2(lift, d);
  return {
    lift,
    launch,
    angle,
    flight: d / (launch * Math.cos(angle)),
    rise: launch * Math.sin(angle),
  };
}

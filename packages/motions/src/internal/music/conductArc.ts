import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare the baton tip between two ictuses: their straight line lifted by the
 * rebound arc `lift sin(pi u)` over the beat's share `u`, clamped to the beat, so the
 * tip leaves each ictus upward and falls into the next from above and every
 * ictus is its beat's lowest point (Rudolf, _The Grammar of Conducting_, 3rd
 * ed., 1995).
 * Parameter from: The ictus the beat leaves, world metres.
 * Parameter to: The ictus the beat falls into, world metres.
 * Parameter lift: The rebound's height at mid-beat, metres.
 * Returns: The tip, world metres, at the beat's share clamped to [0, 1].
 */
export function conductArc(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  lift: number,
): (u: number) => IAutoMovieVector3 {
  const blend: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(from, to);
  return (u: number): IAutoMovieVector3 => {
    const s: number = Math.min(1, Math.max(0, u));
    const line: IAutoMovieVector3 = blend(s);
    line.y += lift * Math.sin(Math.PI * s);
    return line;
  };
}

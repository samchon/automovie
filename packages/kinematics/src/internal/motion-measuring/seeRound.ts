import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { ISurfacePoints } from "./ISurfacePoints";
import { anchorFrame } from "./anchorFrame";
import { pointSurface } from "./pointSurface";

/** A round surface over a flat one. */
interface IRound {
  readonly flat: IAutoMovieResolvedFrame;
  readonly round: IAutoMovieResolvedFrame;

  /** The round surface in the axes of its frame. */
  readonly surface: ISurfacePoints;

  /** Whether the round side is the first one of the relation. */
  readonly first: boolean;
}

/**
 * Find the round side of two surfaces that meet, or `null` where neither is round.
 *
 * A round one over a surface that is not one plane has no known point of touch. A single
 * point touches wherever it is, so the plane of the other frame serves it.
 */
export function seeRound(context: Pick<IMeasureContext, "staging">, a: IAutoMovieResolvedFrame, b: IAutoMovieResolvedFrame): IRound | IMeasureOpen | null {
  const surface = (frame: IAutoMovieResolvedFrame): ISurfacePoints | null => {
    const fixed = anchorFrame(frame);
    return fixed && fixed.body >= 0 ? pointSurface(context.staging.bodies[fixed.body]!.rig, fixed) : null;
  };
  const [own, other] = [surface(a), surface(b)];
  if ((own?.flat ?? true) && (other?.flat ?? true)) return null;
  const single = (one: ISurfacePoints): boolean => one.points.length === 1 && one.radius === 0 && one.disc === null;
  if (other && (own?.flat || (own === null && single(other)))) return { flat: a, round: b, surface: other, first: false };
  if (own && (other?.flat || (other === null && single(own)))) return { flat: b, round: a, surface: own, first: true };
  return { type: "open", missing: "surface that is flat on one side of the relation", halve: false };
}

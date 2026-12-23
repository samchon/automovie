import {
  IAutoMovieSurface,
  IAutoMovieVector3,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { validateSurfaceHeightRule } from "./validateSurfaceHeightRule";

/**
 * Require exactly one height rule or anchor/rampTo statement and check a nondegenerate
 * ramp axis.
 *
 * Height-rule and anchor owners retain their own scalar requirements.
 *
 * A ramp needs a direction, so its second anchor must stand anywhere but
 * straight above or below the first.
 *
 * Missing/conflicting ground and exact field paths are documented.
 *
 * Rule lattice size drives delegated scans; anchor/ramp arithmetic is
 * fixed-size.
 *
 * Height and finite-anchor helpers are reused rather than another ground
 * evaluator.
 *
 * Only collector faults remain; no height sampler/cache or mesh is retained.
 */
export function validateSurfaceGround(
  surface: IAutoMovieSurface,
  path: string,
  collector: IAutoMovieViolationCollector,
): void {
  const rampTo: IAutoMovieVector3 | null = surface.rampTo ?? null;
  const anchored: boolean = surface.anchor !== undefined || rampTo !== null;
  if (surface.height !== undefined) {
    if (anchored)
      collector.push(
        "type",
        `${path}.height`,
        "a surface states its ground once: carry either a height rule or the anchor/rampTo pair, not both",
        surface.height,
      );
    validateSurfaceHeightRule(surface.height, `${path}.height`, collector);
    return;
  }
  if (surface.anchor === undefined) {
    collector.push(
      "type",
      `${path}.height`,
      "a surface must state its ground: give it a height rule or an anchor",
      surface.height,
    );
    return;
  }
  if (rampTo !== null) {
    if (rampTo.x === surface.anchor.x && rampTo.z === surface.anchor.z)
      collector.push(
        "range",
        `${path}.rampTo`,
        "ramp axis is degenerate: rampTo must sit at a different (x, z) than anchor",
        rampTo,
      );
  }
}

import {
  IAutoMovieSurface,
  IAutoMovieVector3,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineProductionValidation } from "../../validation/AutoMovieEngineProductionValidation";
import { MIN_RAMP_AXIS } from "./MIN_RAMP_AXIS";

/**
 * Require exactly one height rule or anchor/rampTo statement and check a nondegenerate
 * ramp axis.
 *
 * Height-rule and anchor owners retain their own scalar requirements.
 *
 * Squared XZ ramp distance below1e-9 is a fixed degeneracy policy, not a1nm
 * linear threshold.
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
    AutoMovieEngineProductionValidation.validateSurfaceHeightRule(
      surface.height,
      `${path}.height`,
      collector,
    );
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
    const ax: number = rampTo.x - surface.anchor.x;
    const az: number = rampTo.z - surface.anchor.z;
    if (ax * ax + az * az < MIN_RAMP_AXIS)
      collector.push(
        "range",
        `${path}.rampTo`,
        "ramp axis is degenerate: rampTo must sit at a different (x, z) than anchor",
        rampTo,
      );
  }
}

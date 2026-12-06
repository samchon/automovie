import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanAuditTangleModel, IAutoMovieMotionHumanColliders, IAutoMovieVector3 } from "@automovie/interface";
import { prepareMotionHumanAuditDepths } from "../../collider-audit/prepareMotionHumanAuditDepths";

import type { Target as AutoMovieMotionHumanAuditTangleModelTarget } from "./Target";

/**
 * Every ordered pair's reference depths, at `i * parts.length + j`: each probe
 * of segment `i` at the deeper of its depths in segment `j` in the two
 * reference postures. Two surfaces that already overlap in a reference posture
 * slide along each other as the body moves, so another corner comes to lie
 * where the first one lay; the pair's deepest reference depth is what every
 * corner of the segment may keep. Where that depth is more than the skin gives,
 * the two colliders occupy one volume by their build and their corners say
 * nothing of the motion. A point of the bone's axis keeps its own.
 * Parameter parts: The segments.
 * Parameter rest: The segments placed in the rest T-pose.
 * Parameter stance: The segments placed in the quiet stance.
 * Returns: Metres per probe of each pair's first segment.
 */
export function baselines(
  parts: readonly IAutoMovieMotionHumanAuditTangleModel.IPart[],
  rest: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  stance: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): Float64Array[] {
  const out: Float64Array[] = new Array(parts.length * parts.length);
  for (let j: number = 0; j < parts.length; j++) {
    const target: ReturnType<typeof prepareMotionHumanAuditDepths> =
      prepareMotionHumanAuditDepths(parts[j]!.shapes);
    const atRest: AutoMovieMotionHumanAuditTangleModelTarget = target(
      rest[j]!,
    );
    const standing: AutoMovieMotionHumanAuditTangleModelTarget = target(
      stance[j]!,
    );
    for (let i: number = 0; i < parts.length; i++) {
      const probes: IAutoMovieVector3[] = parts[i]!.probes;
      const baseline: Float64Array = atRest(probes, rest[i]!);
      const still: Float64Array = standing(probes, stance[i]!);
      for (let k: number = 0; k < baseline.length; k++)
        baseline[k] = Math.max(baseline[k]!, still[k]!);
      const surface: number = parts[i]!.surface;
      let shared: number = 0;
      for (let k: number = 0; k < surface; k++)
        shared = Math.max(shared, baseline[k]!);
      for (let k: number = 0; k < surface; k++)
        baseline[k] =
          shared > AutoMovieEngineFilmTolerance.SELF ? Infinity : shared;
      out[i * parts.length + j] = baseline;
    }
  }
  return out;
}

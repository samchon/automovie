import type { AutoMovieGeometryConstruction } from "@automovie/geometry";

import type { IHumanConstructionProfile } from "../internal/construction-profile/IHumanConstructionProfile";

/**
 * Group the serial profiler's exclusive samples once per geometry operation.
 *
 * The stage totals enclose the body, both arches, tongue and positive globe.
 * Only exclusive phase times enter the four buckets. The residual includes
 * frame assembly, unclassified operations and piece publication. Calls count
 * profiler entries, not faces or triangles, which have their own counters.
 */
export function summarizeHumanConstruction(
  construction: IHumanConstructionProfile,
  body: AutoMovieGeometryConstruction.IRealizationProfile,
): IConstructionBreakdown {
  const conic: AutoMovieGeometryConstruction.IRealizationPhaseProfile = {
    calls: 0,
    exclusiveMs: 0,
  };
  const loft: AutoMovieGeometryConstruction.IRealizationPhaseProfile = {
    calls: 0,
    exclusiveMs: 0,
  };
  const mergeDiff: AutoMovieGeometryConstruction.IRealizationPhaseProfile = {
    calls: 0,
    exclusiveMs: 0,
  };
  const mesh: AutoMovieGeometryConstruction.IRealizationPhaseProfile = {
    calls: 0,
    exclusiveMs: 0,
  };
  function add(
    group: AutoMovieGeometryConstruction.IRealizationPhaseProfile,
    phase: AutoMovieGeometryConstruction.IRealizationPhaseProfile,
  ): void {
    group.calls += phase.calls;
    group.exclusiveMs += phase.exclusiveMs;
  }

  for (const [name, phase] of Object.entries(construction.phases)) {
    if (name.endsWith("Loft") || name.endsWith(".loftCreate")) add(loft, phase);
    else if (name.startsWith("rootMerge.")) add(mergeDiff, phase);
    else if (
      name.startsWith("leaf.") ||
      name.startsWith("nails.") ||
      name === "mouth.cut.sacPart" ||
      name === "eye.cut.pocketPart"
    ) add(conic, phase);
  }

  const runs: AutoMovieGeometryConstruction.IRealizationProfile[] = [
    body,
    ...Object.values(construction.mouthRealizations ?? {}),
  ];
  if (construction.eyeRealization !== undefined)
    runs.push(construction.eyeRealization);
  for (const run of runs)
    for (const [name, phase] of Object.entries(run.phases)) {
      if (name.startsWith("leaf.")) add(loft, phase);
      else if (name.startsWith("merge.") || name.startsWith("diff."))
        add(mergeDiff, phase);
      else if (
        name.startsWith("mesh.") ||
        name.startsWith("grid.") ||
        name.startsWith("fair.") ||
        name.startsWith("skin.")
      ) add(mesh, phase);
    }

  let totalMs: number = body.totalMs;
  for (const stage of construction.stages) totalMs += stage.milliseconds;
  return {
    conic,
    loft,
    mergeDiff,
    mesh,
    otherMs: totalMs - conic.exclusiveMs - loft.exclusiveMs -
      mergeDiff.exclusiveMs - mesh.exclusiveMs,
    totalMs,
  };
}

interface IConstructionBreakdown {
  readonly conic: AutoMovieGeometryConstruction.IRealizationPhaseProfile;
  readonly loft: AutoMovieGeometryConstruction.IRealizationPhaseProfile;
  readonly mergeDiff: AutoMovieGeometryConstruction.IRealizationPhaseProfile;
  readonly mesh: AutoMovieGeometryConstruction.IRealizationPhaseProfile;
  readonly otherMs: number;
  readonly totalMs: number;
}

import type { IAutoMovieModelShapeExtrusion } from "@automovie/interface";

import type { IKeyedSegmentFault } from "./IKeyedSegmentFault";
import type { IResolvedKeyedPaintZone } from "./IResolvedKeyedPaintZone";
import type { ISampledKeyedChain } from "./ISampledKeyedChain";
import type { ISampledKeyedSegment } from "./ISampledKeyedSegment";

/**
 * Resolve extrusion paint zones against a sampled keyed chain using exactly
 * one O(1) lookup per reference. Missing segment keys are reported once at the
 * zone and never silently reassigned to a neighbouring face.
 */
export function resolveKeyedPaintZones(
  chain: ISampledKeyedChain,
  zones: readonly IAutoMovieModelShapeExtrusion.IPaintZone[],
  basePath: readonly (string | number)[] = [],
  onLookup?: () => void,
): {
  readonly zones: readonly IResolvedKeyedPaintZone[];
  readonly faults: readonly IKeyedSegmentFault[];
} {
  const resolved: IResolvedKeyedPaintZone[] = [];
  const faults: IKeyedSegmentFault[] = [];

  for (let i = 0; i < zones.length; ++i) {
    const zone: IAutoMovieModelShapeExtrusion.IPaintZone = zones[i]!;
    onLookup?.();
    const segment: ISampledKeyedSegment | undefined = chain.byKey.get(zone.segment);
    if (!segment) {
      faults.push({
        kind: "missing-segment",
        path: [...basePath, "paintZones", i, "segment"],
        keys: [zone.segment],
        message: `Paint zone "${zone.id}" references missing segment key "${zone.segment}"`,
      });
      continue;
    }
    resolved.push({
      id: zone.id,
      segment: zone.segment,
      points: segment.points,
      ...(zone.material !== undefined ? { material: zone.material } : {}),
      ...(zone.color !== undefined ? { color: zone.color } : {}),
    });
  }

  return { zones: resolved, faults };
}

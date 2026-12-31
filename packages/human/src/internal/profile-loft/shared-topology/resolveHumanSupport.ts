import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { crossHumanLoft } from "./crossHumanLoft";

type Projection = AutoMovieGeometryLoftAssembly.IProjection;

/**
 * A continued interval is only a candidate. A measurement may use it
 * after the original fibre shows its own two signs within the drawing
 * error and the same outward chart as the two incident sections.
 */
export function resolveHumanSupport(
  field: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField>,
  section: Projection & { readonly continuation?: number },
  origin: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  reach: number,
  owner: string,
): boolean {
  if (!section.ambiguous) return true;
  if (section.continuation === undefined) return false;
  const hit = crossHumanLoft(
    field, origin, direction, reach, section.continuation, section, owner, undefined, new Set([owner]),
  );
  return hit.resolved && hit.reading.part === owner;
}

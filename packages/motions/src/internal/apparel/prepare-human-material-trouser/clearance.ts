import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IObservedFace } from "./IObservedFace";
import type { ITrouserPlacement } from "./ITrouserPlacement";
import type { ITrouserProbe } from "./ITrouserProbe";
import type { IWallGap } from "./IWallGap";

/** The nearest wall face a placed solid meets, by exact contact or by edge distance. */
export function clearance(
  probe: ITrouserProbe,
  { transform, walls }: ITrouserPlacement,
  faces: readonly (IObservedFace | undefined)[],
): IWallGap {
  const met: IObservedFace[] = walls.map(
    (index): IObservedFace => faces[index]!,
  );
  const readSegment: ReturnType<ITrouserProbe["segment"]> | undefined = met.some(
    ({ geometry }): boolean => geometry === undefined,
  )
    ? probe.segment(transform)
    : undefined;
  const bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined = met.some(
    ({ geometry }): boolean => geometry !== undefined,
  )
    ? probe.prepared.bounds(transform)
    : undefined;
  let nearest: IWallGap = { gap: Infinity };
  for (const [order, face] of met.entries()) {
    let gap: number = Infinity;
    if (face.geometry === undefined) {
      for (const [edge, from] of face.points.entries())
        gap = Math.min(gap, readSegment!(from, face.points[(edge + 1) % 3]!));
    } else {
      gap = AutoMovieEnginePhysics.readShapePairContact(
        probe.prepared, face.geometry, transform, face.pose,
        [bounds!, face.bounds],
      ).distance;
    }
    if (gap < nearest.gap) nearest = { gap, face: walls[order]! };
  }
  return nearest;
}

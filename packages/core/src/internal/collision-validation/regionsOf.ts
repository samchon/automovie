import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { AutoMovieCoreFraming } from "../../film/camera/AutoMovieCoreFraming";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { ICollisionRegion } from "./ICollisionRegion";
import type { IPreparedPart } from "./IPreparedPart";

/**
 * Fold per-part bounds into the source's named regions for a second broad
 * phase.
 */
export function regionsOf(parts: IPreparedPart[]): ICollisionRegion[] {
  const regions: Map<string, IPreparedPart[]> = new Map();
  for (const part of parts) {
    const id: string = part.source.region ?? "";
    const region: IPreparedPart[] | undefined = regions.get(id);
    if (region === undefined) regions.set(id, [part]);
    else region.push(part);
  }
  return Array.from(
    regions,
    ([id, region]: [string, IPreparedPart[]]): ICollisionRegion => ({
      id,
      bounds: AutoMovieCoreFraming.unionSubjectBoxes(
        region.map((part: IPreparedPart): IAutoMovieSubjectBox => part.bounds),
      )!,
      parts: region,
    }),
  ).sort((a: ICollisionRegion, b: ICollisionRegion): number =>
    compareCodeUnits(a.id, b.id),
  );
}

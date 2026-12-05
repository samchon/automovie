import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { AutoMovieEngineFraming } from "../../film/AutoMovieEngineFraming";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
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
      bounds: AutoMovieEngineFraming.unionSubjectBoxes(
        region.map((part: IPreparedPart): IAutoMovieSubjectBox => part.bounds),
      )!,
      parts: region,
    }),
  ).sort((a: ICollisionRegion, b: ICollisionRegion): number =>
    AutoMovieEngineText.compareCodeUnits(a.id, b.id),
  );
}

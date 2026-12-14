import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieDrawingDesignIndex,
} from "@automovie/interface";

import { boundaryOf } from "../drawing-design/boundaryOf";
import { drawingPartDemand } from "../drawing-design/drawingPartDemand";
import { elementOf } from "../drawing-design/elementOf";
import { indexDrawingDesign } from "../drawing-design/indexDrawingDesign";
import { openingFillElements } from "../drawing-design/openingFillElements";
import { readOpeningNominalExtent } from "../opening-profile/readOpeningNominalExtent";
import type { IOccurrence } from "./IOccurrence";
import type { IOpeningOccurrencesExtent } from "./IOpeningOccurrencesExtent";
import { openingPlace } from "./openingPlace";

/*
 * Prefer the opening's void hull extent, otherwise its placed fill extent,
 * keeping the profile/fill/unmeasured basis and host boundary location.
 * Validated boundary/fill references are premises; this measures nominal world
 * extents rather than leaf-local manufacturing dimensions.
 *
 * One design index shares lookup, staging and part tessellation across the O(O)
 * opening walk; per-occurrence placed geometry remains work, and the index
 * releases with this call while occurrences pass to grouping.
 */
export function openingOccurrences(
  environment: IAutoMovieBuiltEnvironment,
): IOccurrence[] {
  const design: IAutoMovieDrawingDesignIndex = indexDrawingDesign(
    environment,
    drawingPartDemand(
      environment,
      openingFillElements(environment.openings),
      [],
    ),
  );
  return environment.openings.map(
    (opening: IAutoMovieBuiltEnvironment["openings"][number]): IOccurrence => {
      const element: IAutoMovieBuiltElement | undefined =
        opening.fill === null ? undefined : elementOf(design, opening.fill);
      const extent: IOpeningOccurrencesExtent | null = readOpeningNominalExtent(
        design,
        opening,
        () => element,
      );
      return {
        id: opening.id,
        kind: opening.kind,
        model: element?.model ?? null,
        width: extent?.width ?? null,
        height: extent?.height ?? null,
        basis: extent?.basis ?? "unmeasured",
        place: openingPlace(
          environment,
          boundaryOf(design, opening.boundary)!,
        ),
      };
    },
  );
}

import {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieModel,
  IAutoMoviePropBox,
} from "@automovie/interface";
import type { IAutoMoviePassageBlockage } from "@automovie/interface";
import { AutoMovieEngineBuiltEnvironment } from "../../architecture/AutoMovieEngineBuiltEnvironment";
import { builtElementRestMatrices } from "../../architecture/internal/builtElementRestMatrices";
import { AutoMovieEngineFraming } from "../AutoMovieEngineFraming";
import { AutoMovieEngineProp } from "../AutoMovieEngineProp";
import { connectorCorridors } from "./connectorCorridors";
import type { IPropPassage } from "./IPropPassage";

/**
 * Prepare world passage bounds once and return a read-only intrusion query.
 *
 * Openings use the fill model's rest-pose part boxes; absent models or
 * unresolved placement chains are omitted. A held model without vertices
 * inherits builtPlacedPartBoxes' zero-size fallback at the staged fill
 * element's world origin. Connector route segments widen to their greatest
 * section width and clearance height at endpoints and internal section
 * stations, giving an outer axis-aligned corridor bound. Strict interior
 * overlap preserves touching as nonblocking. Results list openings then
 * connectors in declaration order.
 *
 * The environment must remain unchanged while the query is retained. The prop
 * registry validator creates one query per environment only for its current
 * synchronous call; a one-off caller uses propBlockedPassages instead.
 */
export function createPropPassageBlocker(
  environment: IAutoMovieBuiltEnvironment,
): (bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[] {
  const restMatrix: (id: string) => number[] | null =
    builtElementRestMatrices(environment);
  // First declaration wins, as a lookup by `find` would: duplicate ids are a
  // contradiction `validateBuiltEnvironment` refuses, not one to re-decide here.
  const elements: Map<string, IAutoMovieBuiltElement> = new Map();
  for (const element of environment.elements)
    if (!elements.has(element.id)) elements.set(element.id, element);
  const models: Map<string, IAutoMovieModel> = new Map();
  for (const model of environment.models)
    if (!models.has(model.id)) models.set(model.id, model);
  const passages: IPropPassage[] = [];
  for (const opening of environment.openings) {
    if (opening.fill === null) continue;
    const element: IAutoMovieBuiltElement | undefined = elements.get(
      opening.fill,
    );
    const model: IAutoMovieModel | undefined =
      element === undefined || element.model === null
        ? undefined
        : models.get(element.model);
    const matrix: number[] | null = restMatrix(opening.fill);
    if (model === undefined || matrix === null) continue;
    const reveal: IAutoMoviePropBox = AutoMovieEngineFraming.unionSubjectBoxes(
      AutoMovieEngineBuiltEnvironment.placedPartBoxes(model, matrix),
    )!;
    passages.push({ kind: "opening", id: opening.id, bounds: [reveal] });
  }
  for (const connector of environment.connectors)
    passages.push({
      kind: "connector",
      id: connector.id,
      bounds: connectorCorridors(connector),
    });
  return (bounds: IAutoMoviePropBox): IAutoMoviePassageBlockage[] => {
    const blocked: IAutoMoviePassageBlockage[] = [];
    for (const passage of passages)
      if (
        passage.bounds.some((corridor: IAutoMoviePropBox): boolean =>
          AutoMovieEngineProp.propBoundsOverlap(bounds, corridor),
        )
      )
        blocked.push({ kind: passage.kind, id: passage.id });
    return blocked;
  };
}

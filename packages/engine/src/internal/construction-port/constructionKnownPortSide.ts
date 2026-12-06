import type {
  IAutoMovieConstructionKnownPort,
  IAutoMovieConstructionKnownPortSide,
  IAutoMovieConstructionKnownPortSource,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";

/*
 * Resolve explicit original owners and material/binding references without
 * inferred aliases.
 */
export function constructionKnownPortSide(
  source: IAutoMovieConstructionKnownPortSource,
  input: IAutoMovieConstructionKnownPort.ISide,
): IAutoMovieConstructionKnownPortSide {
  const field: IAutoMovieSolidSurface | undefined = source.fields.get(
    input.field,
  );
  const map: IAutoMovieConstructionKnownPortSource.IMap | undefined =
    source.maps.get(input.map);
  if (
    field === undefined ||
    map === undefined ||
    !input.boundary ||
    !input.material ||
    !input.binding
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "A known port has a missing original field/map/boundary/material/binding owner.",
    );
  return { field: field!, map: map! };
}

import type { IAutoMoviePartPlacement } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { asPartUse } from "./asPartUse";
import { declareSpacePlacement } from "./declareSpacePlacement";

/** Keep the author's keyed groups intact for the compiler to expand in each enclosing space. */
export function declareRoomPlacementSet(
  input: AutoMovieArchetypeEnvironmentFurnishing.IPlacementSetProps,
  additional?: readonly IAutoMoviePartPlacement[],
): readonly IAutoMoviePartPlacement[] {
  const places: IAutoMoviePartPlacement[] = [];
  for (const { name, part, frame, location } of input.pieces ?? [])
    places.push(declareSpacePlacement(name, part, frame, location));
  for (const { name, part, frame, copies, location } of input.groups ?? []) {
    const use = AutoMovieArchetypePart.repeat(asPartUse(part), copies);
    places.push(declareSpacePlacement(name, use, frame, location));
  }
  if (additional)
    for (const place of additional) places.push(place);
  return places;
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeIcePatch } from "../../models/sport/field/AutoMovieArchetypeIcePatch";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { declareIcePatch } from "./declareIcePatch";

/** Declare a level ice patch of an authored size. */
export function createIcePatchArchetype(
  params: AutoMovieArchetypeIcePatch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  "surface",
  AutoMovieArchetypeIcePatch.Dimension
> {
  return declareIcePatch(
    {
      family: "icePatch",
      units: { width: "m", length: "m", thickness: "m", mass: "kg" },
      seed,
      fixed: params,
      limits: {
        width: authoredLimit("m", "Authored width of the patch along X"),
        length: authoredLimit("m", "Authored length of the patch along Z"),
        thickness: authoredLimit("m", "Authored depth of the ice"),
      },
    },
    params,
  );
}

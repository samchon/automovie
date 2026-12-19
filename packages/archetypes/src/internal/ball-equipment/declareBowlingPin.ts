import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { PRODUCT } from "../model-laws/PRODUCT";
import { BOWLING_PIN_CROWN } from "./BOWLING_PIN_CROWN";
import { BOWLING_PIN_PROFILE } from "./BOWLING_PIN_PROFILE";

/** A turned wooden pin standing on its base, with two red neck bands. */
export function declareBowlingPin(
  dimensions: IAutoMovieModelDimensions<"mass">,
  id: string | undefined,
): IAutoMovieModelDeclaration<"base" | "belly", "mass"> {
  const stations = [...BOWLING_PIN_PROFILE, ...BOWLING_PIN_CROWN].map(
    ([height, diameter]) => ({
      y: AutoMovieCoreModelCompiler.derive(PRODUCT, {
        a: height,
        b: AutoMovieArchetypeUnits.INCH,
      }),
      outer: AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 0.5, powers: { diameter: 1, inch: 1 } }] },
        { diameter, inch: AutoMovieArchetypeUnits.INCH },
      ),
    }),
  );
  return {
    id,
    name: "ten-pin bowling pin",
    dimensions,
    parts: stations.slice(1).map(
      (station, index): IAutoMovieModelElement => ({
        id: `section-${index + 1}`,
        color: index === 8 || index === 10 ? "#b12731" : "#f7f2e9",
        shape: {
          type: "tube",
          stations: [stations[index]!, station],
          segments: 12,
        },
      }),
    ),
    sites: [
      { id: "base", kind: "socket", at: { part: null } },
      {
        id: "belly",
        kind: "socket",
        at: {
          part: null,
          offset: {
            y: AutoMovieCoreModelCompiler.derive(PRODUCT, {
              a: 4.5,
              b: AutoMovieArchetypeUnits.INCH,
            }),
          },
        },
      },
    ],
    physics: { mass: dimensions.values.mass!, material: "wood" },
  };
}

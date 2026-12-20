import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BOWLING_PIN_CROWN } from "./BOWLING_PIN_CROWN";
import { BOWLING_PIN_PROFILE } from "./BOWLING_PIN_PROFILE";

/** A turned wooden pin standing on its base, with two red neck bands. */
export function declareBowlingPin(
  draw: IAutoMovieModelDraw<"mass">,
  params: AutoMovieArchetypeBowlingPin.ICreateParams,
): IAutoMovieModelDeclaration<"base" | "belly", "mass"> {
  const stations = [...BOWLING_PIN_PROFILE, ...BOWLING_PIN_CROWN].map(
    ([height, diameter]) => ({
      y: height * AutoMovieArchetypeUnits.INCH,
      outer: diameter * AutoMovieArchetypeUnits.INCH / 2,
    }),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bowlingPin",
    name: "ten-pin bowling pin",
    draw,
    parts: stations.slice(1).map(
      (station, index): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "mass"> => ({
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
            y: 4.5 * AutoMovieArchetypeUnits.INCH,
          },
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}

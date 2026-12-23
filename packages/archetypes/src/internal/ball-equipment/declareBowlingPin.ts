import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BOWLING_PIN_TOP } from "./BOWLING_PIN_TOP";
import { BOWLING_PIN_PROFILE } from "./BOWLING_PIN_PROFILE";

const { INCH } = AutoMovieArchetypeUnits;

/** Bands of the round top from its middle to its pole, a count. */
const LATITUDES = 6;

/** A turned wooden pin standing on its base, with two red neck bands. */
export function declareBowlingPin(
  draw: IAutoMovieModelDraw<"mass">,
  params: AutoMovieArchetypeBowlingPin.ICreateParams,
): IAutoMovieModelDeclaration<"base" | "belly", "mass"> {
  const { height: tall, radius } = BOWLING_PIN_TOP;
  // The turned profile runs up to the middle of the round top.
  const middle: number = tall - radius;
  const profile = [...BOWLING_PIN_PROFILE, [middle, 2 * radius]] as const;
  const stations = profile.map(
    ([height, diameter]) => ({
      y: height * INCH,
      outer: diameter * INCH / 2,
    }),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bowlingPin",
    name: "ten-pin bowling pin",
    draw,
    parts: [...stations.slice(1).map(
      (station, index): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "mass"> => ({
        id: `section-${index + 1}`,
        color: index === 8 || index === 10 ? "#b12731" : "#f7f2e9",
        shape: {
          type: "tube",
          stations: [stations[index]!, station],
          segments: 12,
        },
      }),
    ), {
      id: "crown",
      color: "#f7f2e9",
      shape: {
        // Solid: the round's rings up to its pole.
        type: "tube",
        stations: Array.from({ length: LATITUDES + 1 }, (_, row) => ({
          y: radius * INCH * Math.sin((row * Math.PI) / (2 * LATITUDES)),
          outer:
            row === LATITUDES
              ? 0
              : radius * INCH * Math.cos((row * Math.PI) / (2 * LATITUDES)),
        })),
        segments: 12,
      },
    }],
    connections: [
      {
        parent: { part: null, offset: { y: middle * INCH } },
        child: { part: "crown" },
      },
    ],
    sites: [
      { id: "base", kind: "socket", at: { part: null } },
      {
        id: "belly",
        kind: "socket",
        at: {
          part: null,
          offset: {
            y: 4.5 * INCH,
          },
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}

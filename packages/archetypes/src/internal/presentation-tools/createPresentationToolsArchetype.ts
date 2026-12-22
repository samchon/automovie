import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { PRESENTATION_UNITS } from "./PRESENTATION_UNITS";
import { declareBoardEraser } from "./declareBoardEraser";
import { declareLaserPointer } from "./declareLaserPointer";
import { declareWhiteboardMarker } from "./declareWhiteboardMarker";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/** A whiteboard marker, a board eraser or a laser pointer. */
export function createPresentationToolsArchetype(
  params: AutoMovieArchetypePresentationTools.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypePresentationTools.Kind
  >(
    "presentationTools",
    PRESENTATION_UNITS,
    {
      whiteboardMarker: ["length", "diameter", "tipLength", "capLength", "mass"],
      boardEraser: ["length", "width", "bodyHeight", "feltThickness", "mass"],
      laserPointer: [
        "length",
        "diameter",
        "buttonDiameter",
        "buttonTravel",
        "mass",
      ],
    },
    params.kind,
    params,
    seed,
    [
      {
        terms: { capLength: 1, tipLength: -1.25 },
        minimum: 0,
        reason: "The cap closes over the tip.",
      },
      {
        terms: { diameter: 0.2, buttonTravel: -1 },
        minimum: 0,
        reason: "The button's travel stays inside the body.",
      },
      {
        terms: { diameter: 0.6, buttonDiameter: -1 },
        minimum: 0,
        reason: "The button lies on the round of the body.",
      },
    ],
  );
  if (params.kind === "whiteboardMarker")
    return declareWhiteboardMarker(params, draw);
  if (params.kind === "boardEraser") return declareBoardEraser(params, draw);
  return declareLaserPointer(params, draw);
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { declareBoardEraser } from "./declareBoardEraser";
import { declareLaserPointer } from "./declareLaserPointer";
import { declareWhiteboardMarker } from "./declareWhiteboardMarker";
import { PRESENTATION_UNITS } from "./PRESENTATION_UNITS";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/** A whiteboard marker, a board eraser or a laser pointer. */
export function createPresentationToolsArchetype(
  params: AutoMovieArchetypePresentationTools.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypePresentationTools.Kind>(
    "presentationTools",
    PRESENTATION_UNITS,
    {
      whiteboardMarker: ["length", "diameter", "tipLength", "capLength", "mass"],
      boardEraser: ["length", "width", "bodyHeight", "feltThickness", "mass"],
      laserPointer: ["length", "diameter", "buttonDiameter", "buttonTravel", "mass"],
    },
    params.kind,
    params,
    seed,
    params.kind === "whiteboardMarker"
      ? [{ terms: { capLength: 1, tipLength: -1 }, minimum: 0, reason: "The cap covers the tip." }]
      : params.kind === "laserPointer"
        ? [
            { terms: { diameter: 1, buttonTravel: -2 }, minimum: 0, reason: "The button's travel stays inside the body." },
            { terms: { diameter: 1, buttonDiameter: -1 }, minimum: 0, reason: "The button is no wider than the body." },
          ]
        : [],
  );
  if (params.kind === "whiteboardMarker") return declareWhiteboardMarker(params, draw);
  if (params.kind === "boardEraser") return declareBoardEraser(params, draw);
  return declareLaserPointer(params, draw);
}

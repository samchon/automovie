import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { scaled } from "../authored-measures/scaled";
import { difference } from "../authored-measures/difference";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { PRESENTATION_BUILD } from "./PRESENTATION_BUILD";
import { PRESENTATION_UNITS } from "./PRESENTATION_UNITS";
import { declareBoardEraser } from "./declareBoardEraser";
import { declareLaserPointer } from "./declareLaserPointer";
import { declareWhiteboardMarker } from "./declareWhiteboardMarker";
import { declareWhiteboardMarkerCap } from "./declareWhiteboardMarkerCap";

/** A whiteboard marker, its cap, a board eraser or a laser pointer. */
export function createPresentationToolsArchetype(
  params: AutoMovieArchetypePresentationTools.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const build: AutoMovieArchetypePresentationTools.IBuild = {
    ...PRESENTATION_BUILD,
    ...params.build,
  };
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypePresentationTools.Kind
  >(
    "presentationTools",
    PRESENTATION_UNITS,
    {
      whiteboardMarker: ["length", "diameter", "tipLength", "mass"],
      whiteboardMarkerCap: ["diameter", "tipLength", "capLength", "mass"],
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
        terms: { length: 1, tipLength: -1 },
        minimum: 0,
        reason: "The barrel runs on from its plug.",
      },
      {
        terms: { capLength: 1, tipLength: -1 },
        minimum: 0,
        reason: "The cap closes over the tip.",
      },
      ...("capLength" in params
        ? [
            {
              // The marker it fits has the same diameter and the same build.
              terms: { diameter: difference<never>(build.bore, build.plug) },
              minimum: 0,
              reason: "The cap goes on over the marker's neck.",
            },
          ]
        : []),
      {
        // The foot lies its own share of the radius below the body's top.
        terms: { diameter: difference<never>(1, scaled<never>(0.5, build.key.foot)), buttonTravel: -1 },
        minimum: 0,
        reason: "The button's travel stays inside the body.",
      },
    ],
  );
  switch (params.kind) {
    case "whiteboardMarker":
      return declareWhiteboardMarker(params, draw, build);
    case "whiteboardMarkerCap":
      return declareWhiteboardMarkerCap(params, draw, build);
    case "boardEraser":
      return declareBoardEraser(params, draw, build);
    case "laserPointer":
      return declareLaserPointer(params, draw, build);
  }
}

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

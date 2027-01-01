import type { AutoMovieArchetypePresentationTools } from "../../../../templates/props/AutoMovieArchetypePresentationTools";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { PRESENTATION_BUILD } from "../presentation-tools/PRESENTATION_BUILD";
import { declareMarkerPart } from "./declareMarkerPart";
import { PRESENTATION_TOOLS_REFERENCE } from "./PRESENTATION_TOOLS_REFERENCE";
import { declareMarkerCapPart } from "./declareMarkerCapPart";
import { declareBoardEraserPart } from "./declareBoardEraserPart";
import { declareLaserPointerPart } from "./declareLaserPointerPart";

export function selectPresentationToolsPart(params: AutoMovieArchetypePresentationTools.IPartParams): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypePresentationTools.IBuild = { ...PRESENTATION_BUILD, ...params.build };
  switch (params.kind) {
    case "whiteboardMarker":
      return declareMarkerPart(params, PRESENTATION_TOOLS_REFERENCE.whiteboardMarker, build);
    case "whiteboardMarkerCap":
      return declareMarkerCapPart(params, PRESENTATION_TOOLS_REFERENCE.whiteboardMarkerCap, build);
    case "boardEraser":
      return declareBoardEraserPart(params, PRESENTATION_TOOLS_REFERENCE.boardEraser, build);
    case "laserPointer":
      return declareLaserPointerPart(params, PRESENTATION_TOOLS_REFERENCE.laserPointer, build);
  }
}

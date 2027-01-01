import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypePresentationTools } from "../../../../templates/props/AutoMovieArchetypePresentationTools";

export const PRESENTATION_TOOLS_CHOICES = {
  kind: kindsOf<AutoMovieArchetypePresentationTools.Kind>({
    whiteboardMarker: true,
    whiteboardMarkerCap: true,
    boardEraser: true,
    laserPointer: true,
  }),
} as const;

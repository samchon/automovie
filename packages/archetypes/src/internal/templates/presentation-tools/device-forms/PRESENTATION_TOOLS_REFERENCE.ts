import type { AutoMovieArchetypePresentationTools } from "../../../../templates/props/AutoMovieArchetypePresentationTools";

export const PRESENTATION_TOOLS_REFERENCE = {
  whiteboardMarker: {
    length: 0.11,
    diameter: 0.018,
    tipLength: 0.008,
    mass: 0.016,
  },
  whiteboardMarkerCap: {
    diameter: 0.018,
    tipLength: 0.008,
    capLength: 0.03,
    mass: 0.004,
  },
  boardEraser: {
    length: 0.14,
    width: 0.055,
    bodyHeight: 0.025,
    feltThickness: 0.01,
    mass: 0.08,
  },
  laserPointer: {
    length: 0.13,
    diameter: 0.014,
    buttonDiameter: 0.007,
    buttonTravel: 0.001,
    mass: 0.05,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypePresentationTools.Kind, Readonly<Partial<Record<AutoMovieArchetypePresentationTools.Dimension, number>>>>
>;

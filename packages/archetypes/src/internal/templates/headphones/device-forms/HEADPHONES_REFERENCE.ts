import type { AutoMovieArchetypeHeadphones } from "../../../../templates/props/AutoMovieArchetypeHeadphones";

export const HEADPHONES_REFERENCE: Readonly<
  Record<AutoMovieArchetypeHeadphones.Kind, Readonly<Record<AutoMovieArchetypeHeadphones.AuthoredDimension, number>>>
> = {
  overEar: {
    width: 0.15,
    cupDiameter: 0.09,
    cupDepth: 0.03,
    bandHeight: 0.105,
    bandThickness: 0.005,
    stretch: 0.015,
    swivel: 90,
    mass: 0.27,
  },
  onEar: {
    width: 0.15,
    cupDiameter: 0.066,
    cupDepth: 0.024,
    bandHeight: 0.115,
    bandThickness: 0.004,
    stretch: 0.015,
    swivel: 90,
    mass: 0.19,
  },
};

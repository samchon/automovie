import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";

/**
 * The cartoon that `outfit-cartoon` draws: two steps of light, a rosy shadow and
 * a thin dark brown line.
 *
 * ESTIMATE: judged on stills of a clothed figure's face, bust and whole body
 * beside two bolder versions.
 */
export const HUMAN_CAPTURE_CARTOON: IAutoMovieRenderStyleCartoon = {
  type: "cartoon",
  steps: 2,
  shadow: { r: 0.8, g: 0.7, b: 0.75, a: null, hex: null },
  line: {
    width: 0.0019,
    stroke: 0.0022,
    color: { r: 0.13, g: 0.05, b: 0.06, a: null, hex: null },
  },
};

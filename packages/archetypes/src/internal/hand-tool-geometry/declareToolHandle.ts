import type {
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { HAND_TOOL_DRAW_GRIP } from "./HAND_TOOL_DRAW_GRIP";

/**
 * A straight round handle along `+Y` from the origin, and the hold on it.
 *
 * The grasp faces `-Z` and spans up to 0.12 metres, beside the working end or,
 * with `atButt`, beside the butt.
 */
export function declareToolHandle(
  length: number,
  radius: number,
  options: {
    steel?: boolean;
    precision?: boolean;
    round?: boolean;
    atButt?: boolean;
  } = {},
): { part: IAutoMovieModelElement; site: IAutoMovieModelSite<"grip"> } {
  const held: number = Math.min(length, HAND_TOOL_DRAW_GRIP);
  return {
    part: {
      id: "handle",
      shape: {
        type: "strut",
        radius,
        from: { part: null },
        to: { part: null, offset: { y: length } },
      },
      color: options.steel === true ? "#b9bcc0" : "#8a5a35",
      surface: options.steel === true ? "steel" : undefined,
    },
    site: {
      id: "grip",
      kind: "handle",
      symmetry: options.round === true ? "round" : "half",
      at: {
        part: "handle",
        align: { y: options.atButt === true ? "min" : "max" },
        offset: { y: options.atButt === true ? held / 2 : -held / 2 },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
      },
      grip: options.precision === true ? "precision" : "power",
      aperture: 2 * radius,
      length: held,
    },
  };
}

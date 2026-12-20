import type {
  IAutoMovieModelElement,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { HAND_TOOL_DRAW_GRIP } from "./HAND_TOOL_DRAW_GRIP";

/**
 * A straight round handle along `+Y` from the origin, and the hold on it.
 *
 * The grasp faces `-Z` and spans up to 0.12 metres, beside the working end or,
 * with `atButt`, beside the butt.
 *
 * @param length Authored length or a difference of two measured lengths.
 */
export function declareToolHandle(
  length: IAutoMovieModelDeclaration.IBind<number, "length" | "blade" | "bowl">,
  options: {
    steel?: boolean;
    precision?: boolean;
    round?: boolean;
    atButt?: boolean;
  } = {},
): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "length" | "blade" | "bowl" | "gripDiameter">;
  site: IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"grip">, "length" | "blade" | "bowl" | "gripDiameter">;
} {
  const diameter = { dimension: "gripDiameter" } as const;
  const held = { operator: "min", left: length, right: HAND_TOOL_DRAW_GRIP } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const middle = { operator: "*", left: options.atButt ? 0.5 : -0.5, right: held } as const;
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
        offset: { y: middle },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
      },
      grip: options.precision === true ? "precision" : "power",
      aperture: diameter,
      length: held,
    },
  };
}

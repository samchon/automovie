import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { HAND_TOOL_DRAW_GRIP } from "./HAND_TOOL_DRAW_GRIP";

/**
 * A straight round handle along `+Y` from the origin, and the hold on it.
 *
 * The grasp faces `-Z` and spans up to 0.12 metres, beside the working end or,
 * with `atButt`, beside the butt.
 *
 * @param terms The handle's length, as the terms of its law.
 * @param values The drawn figures the terms read, with the grip diameter that
 *   sizes the handle.
 */
export function declareToolHandle<Dimension extends string>(
  terms: readonly IAutoMovieModelLaw.ITerm<Dimension>[],
  values: Readonly<Record<Dimension | "gripDiameter", number>>,
  options: {
    steel?: boolean;
    precision?: boolean;
    round?: boolean;
    atButt?: boolean;
  } = {},
): { part: IAutoMovieModelElement; site: IAutoMovieModelSite<"grip"> } {
  const length: number = AutoMovieCoreModelCompiler.derive({ terms }, values);
  const held: number = AutoMovieCoreModelCompiler.derive(
    { terms, most: HAND_TOOL_DRAW_GRIP },
    values,
  );
  const radius: number = AutoMovieCoreModelCompiler.derive<"gripDiameter">(
    { terms: [{ factor: 0.5, powers: { gripDiameter: 1 } }] },
    { gripDiameter: values.gripDiameter },
  );
  // From the held end to the hold's middle, half the held run either way.
  const middle: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: options.atButt === true ? 0.5 : -0.5, powers: { held: 1 } },
      ],
    },
    { held },
  );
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
      aperture: values.gripDiameter,
      length: held,
    },
  };
}

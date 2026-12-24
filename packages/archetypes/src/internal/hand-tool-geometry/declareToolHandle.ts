import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/**
 * A straight round handle along `+Y` from the origin, and the hold on it.
 *
 * The grasp faces `-Z` and spans up to the tool's `gripLength`, beside the
 * working end or, with `atButt`, beside the butt.
 *
 * @param length The height its upper end stands at, a difference of two
 *   measured lengths.
 * @param options Its look, its hold, the density of its material beside the
 *   other parts, and the height it starts from where something hangs below it.
 */
export function declareToolHandle(
  length: Arithmetic,
  options: {
    steel?: boolean;
    precision?: boolean;
    round?: boolean;
    atButt?: boolean;
    density?: number;
    start?: Arithmetic;
  } = {},
): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, HandToolDrawDimension>;
  site: IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"grip">, HandToolDrawDimension>;
} {
  const diameter = quantity<HandToolDrawDimension>("gripDiameter");
  const held: Bind = {
    operator: "min",
    left: options.start === undefined
      ? length
      : difference(length, options.start),
    right: { dimension: "gripLength" },
  };
  return {
    part: {
      id: "handle",
      shape: {
        type: "strut",
        radius: scaled(0.5, diameter),
        from: options.start === undefined
          ? { part: null }
          : { part: null, offset: { y: options.start } },
        to: { part: null, offset: { y: length } },
      },
      color: options.steel === true ? "#b9bcc0" : "#8a5a35",
      surface: options.steel === true ? "steel" : undefined,
      density: options.density,
    },
    site: {
      id: "grip",
      kind: "handle",
      symmetry: options.round === true ? "round" : "half",
      at: {
        part: "handle",
        align: { y: options.atButt === true ? "min" : "max" },
        offset: { y: scaled(options.atButt === true ? 0.5 : -0.5, held) },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
      },
      grip: options.precision === true ? "precision" : "power",
      aperture: diameter,
      length: held,
    },
  };
}
type Bind = IAutoMovieModelDeclaration.IBind<number, HandToolDrawDimension>;

type Arithmetic = IAutoMovieModelDeclaration.IArithmetic<HandToolDrawDimension>;

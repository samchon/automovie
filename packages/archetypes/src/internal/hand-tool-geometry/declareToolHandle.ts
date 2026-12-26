import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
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
 * @param color Its color.
 * @param options Its steel, its hold, the density of its material beside the
 *   other parts, and the height it starts from where something hangs below it.
 */
export function declareToolHandle(
  length: Arithmetic,
  color: string,
  options: {
    steel?: boolean;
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
      color,
      roughness: options.steel === true
        ? SURFACE_ROUGHNESS.polishedSteel
        : SURFACE_ROUGHNESS.wornGrip,
      surface: options.steel === true ? "steel" : undefined,
      density: options.density,
    },
    site: {
      id: "grip",
      symmetry: options.round === true ? "round" : "half",
      at: {
        part: "handle",
        align: { y: options.atButt === true ? "min" : "max" },
        offset: { y: scaled(options.atButt === true ? 0.5 : -0.5, held) },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
      },
      aperture: diameter,
      length: held,
    },
  };
}
type Bind = IAutoMovieModelDeclaration.IBind<number, HandToolDrawDimension>;

type Arithmetic = IAutoMovieModelDeclaration.IArithmetic<HandToolDrawDimension>;

import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePadelCourtPart } from "../../internal/templates/padel-court/declarePadelCourtPart";

/** A padel court with its glass walls, mesh fences and net. */
export namespace AutoMovieArchetypePadelCourt {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The free sizes of the court, metres unless stated. */
  export type Shape =
    | "length" | "width" | "net" | "netEnd" | "netBand" | "netBandThickness"
    | "netMesh" | "twine" | "post" | "postHeight" | "wall" | "step" | "panel"
    | "sheet" | "fence" | "endFence" | "openingWidth" | "openingHeight"
    | "mesh" | "wire" | "frame" | "netDensity" | "fenceDensity";

  /** The parts that have a color of their own. */
  export type Colored = "net" | "band" | "glass" | "steel";

  /** The dimensions the author may state. */
  export type Dimension = Shape | "mass";

  /** Each padel court dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", net: "m", netEnd: "m", netBand: "m", netBandThickness: "m",
    netMesh: "m", twine: "m", post: "m", postHeight: "m", wall: "m", step: "m", panel: "m",
    sheet: "m", fence: "m", endFence: "m", openingWidth: "m", openingHeight: "m",
    mesh: "m", wire: "m", frame: "m", netDensity: "", fenceDensity: "", mass: "kg",
  };

  /** Reference measurements in metres, ratios and kilograms. */
  export const REFERENCE = {
    length: 20, width: 10, net: 0.88, netEnd: 0.92, netBand: 0.05, netBandThickness: 0.006,
    netMesh: 0.045, twine: 0.003, post: 0.06, postHeight: 1, wall: 3, step: 2, panel: 2,
    sheet: 0.012, fence: 3, endFence: 4, openingWidth: 2, openingHeight: 2.2,
    mesh: 0.05, wire: 0.0025, frame: 0.08, netDensity: 0.05, fenceDensity: 0.25, mass: 8000,
  } as const;

  /** Default colors by part. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    net: "#202020",
    band: "#f7f7f7",
    glass: "#cfe3ea",
    steel: "#20262b",
  };

  /** A padel court enclosure as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Shape, Measure>>> {
    readonly massKg?: Measure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a padel court enclosure centered under its net. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePadelCourtPart(params);
  }
}

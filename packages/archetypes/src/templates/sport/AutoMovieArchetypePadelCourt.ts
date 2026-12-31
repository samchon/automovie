import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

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

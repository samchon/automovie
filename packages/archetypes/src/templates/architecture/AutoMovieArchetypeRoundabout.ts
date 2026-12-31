import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareRoundaboutPart } from "../../internal/templates/roundabout/declareRoundaboutPart";
import { ROUNDABOUT_CONSTANTS } from "../../internal/templates/roundabout/ROUNDABOUT_CONSTANTS";

/** A playground roundabout that its riders push round. */
export namespace AutoMovieArchetypeRoundabout {
  /** Places and controls: `disc` turns the platform about `+Y` without end; `platform` and `bar0`, `bar1`... ride it. */
  export type Affordance = "disc" | "platform" | `bar${number}`;

  /** The disc radius, height, deck, spindle, bars, mass and its derived bar reach. */
  export type Dimension =
    | "radius" | "height" | "deck" | "spindleRadius" | "inboard"
    | "barHeight" | "barDiameter" | "gripLength" | "barReach"
    | "mass" | "discMass";

  /** What has a colour of its own. */
  export type Colored = "spindle" | "platform" | "bar";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = ROUNDABOUT_CONSTANTS.colors;

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = ROUNDABOUT_CONSTANTS.units;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = ROUNDABOUT_CONSTANTS.reference;

  /** Parameters for declaring a playground roundabout as a reusable part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "barReach">, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** Number of upright grab bars evenly spaced around the disc, at least 1; four when absent. */
    readonly bars?: number;
    /** Colour overrides. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a playground roundabout as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRoundaboutPart(params);
  }
}

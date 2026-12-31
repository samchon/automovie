import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareRoundaboutPart } from "../../internal/templates/roundabout/declareRoundaboutPart";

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
  export const COLORS: Readonly<Record<Colored, string>> = {
    spindle: "#555555",
    platform: "#3a86ff",
    bar: "#333333",
  };

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    radius: "m", height: "m", deck: "m", spindleRadius: "m", inboard: "m",
    barHeight: "m", barDiameter: "m", gripLength: "m", barReach: "m",
    mass: "kg", discMass: "kg",
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 0.2,
    radius: 1.5,
    mass: 290,
    discMass: 235,
    spindleRadius: 0.06,
    deck: 0.03,
    inboard: 0.1,
    barHeight: 0.8,
    barDiameter: 0.03,
    gripLength: 0.2,
  } as const satisfies Readonly<Record<Exclude<Dimension, "barReach">, number>>;

  /** Parameters for declaring a playground roundabout as a reusable part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "barReach">, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** Number of upright grab bars evenly spaced around the disc, at least 1; four when absent. */
    readonly bars?: number;
    /** Colour overrides. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a playground roundabout as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRoundaboutPart(params, { colors: COLORS, reference: REFERENCE, units: UNITS });
  }
}

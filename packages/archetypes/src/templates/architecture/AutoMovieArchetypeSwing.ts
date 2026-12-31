import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSwingPart } from "../../internal/templates/swing/declareSwingPart";
import { SWING_CONSTANTS } from "../../internal/templates/swing/SWING_CONSTANTS";

/** A playground swing on two chains under a fixed crossbeam. */
export namespace AutoMovieArchetypeSwing {
  /** Places and controls: `swing` swings the seat and chains; `seat`, `leftChain` and `rightChain` ride it. */
  export type Affordance = "swing" | "seat" | "leftChain" | "rightChain";

  /** The pivot, clearance, seat, chain and frame sizes and masses. */
  export type Dimension =
    | "pivot" | "clearance" | "seatWidth" | "seatDepth" | "thickness"
    | "chainDiameter" | "grip" | "gripLength" | "sideAllowance"
    | "postDiameter" | "beamDiameter" | "mass" | "seatMass";

  /** What has a colour of its own. */
  export type Colored = "frame" | "seat" | "chain";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SWING_CONSTANTS.colors;

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SWING_CONSTANTS.units;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = SWING_CONSTANTS.reference;

  /** Parameters for declaring a playground swing as a reusable part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** Colour overrides. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a playground swing as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSwingPart(params);
  }
}

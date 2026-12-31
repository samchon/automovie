import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSwingPart } from "../../internal/templates/swing/declareSwingPart";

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
  export const COLORS: Readonly<Record<Colored, string>> = {
    frame: "#2d6a4f",
    seat: "#222222",
    chain: "#9a9a9a",
  };

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    pivot: "m", clearance: "m", seatWidth: "m", seatDepth: "m", thickness: "m",
    chainDiameter: "m", grip: "m", gripLength: "m", sideAllowance: "m",
    postDiameter: "m", beamDiameter: "m", mass: "kg", seatMass: "kg",
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    pivot: 2.4,
    clearance: 0.4,
    seatWidth: 0.45,
    seatDepth: 0.17,
    grip: 0.6,
    sideAllowance: 0.3,
    postDiameter: 0.08,
    beamDiameter: 0.1,
    seatMass: 4,
    mass: 104,
    thickness: 0.03,
    chainDiameter: 0.02,
    gripLength: 0.2,
  } as const satisfies Readonly<Record<Dimension, number>>;

  /** Parameters for declaring a playground swing as a reusable part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** Colour overrides. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a playground swing as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSwingPart(params, { colors: COLORS, reference: REFERENCE, units: UNITS });
  }
}

import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSeesawPart } from "../../internal/templates/seesaw/declareSeesawPart";

/** A playground seesaw with a seat at each end and handles inboard of them. */
export namespace AutoMovieArchetypeSeesaw {
  /** Places and controls: `beam` rocks the beam with its seats and handles; `frontSeat`/`rearSeat` and the four grips ride it. */
  export type Affordance =
    | "beam"
    | "frontSeat" | "rearSeat"
    | "frontLeftGrip" | "frontRightGrip" | "rearLeftGrip" | "rearRightGrip";

  /** The pivot height, post and beam sizes, seat and handle fittings, and masses. */
  export type Dimension =
    | "pivot" | "length" | "postWidth" | "beamWidth" | "beamDepth"
    | "seatWidth" | "seatDepth" | "seatThickness"
    | "handleRise" | "handleInset" | "handleDiameter"
    | "gripOffset" | "gripLength" | "mass" | "beamMass";

  /** What has a colour of its own. */
  export type Colored = "post" | "beam" | "seat" | "handle";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    post: "#c1121f",
    beam: "#ffb703",
    seat: "#e04028",
    handle: "#333333",
  };

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    pivot: "m", length: "m", postWidth: "m", beamWidth: "m", beamDepth: "m",
    seatWidth: "m", seatDepth: "m", seatThickness: "m", handleRise: "m",
    handleInset: "m", handleDiameter: "m", gripOffset: "m", gripLength: "m",
    mass: "kg", beamMass: "kg",
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    pivot: 0.55,
    length: 3,
    mass: 68,
    beamMass: 32,
    beamWidth: 0.12,
    beamDepth: 0.08,
    postWidth: 0.2,
    seatWidth: 0.3,
    seatDepth: 0.3,
    seatThickness: 0.04,
    handleRise: 0.45,
    handleInset: 0.15,
    handleDiameter: 0.03,
    gripOffset: 0.12,
    gripLength: 0.1,
  } as const satisfies Readonly<Record<Dimension, number>>;

  /** Parameters for declaring a playground seesaw as a reusable part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** Colour overrides. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a playground seesaw as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSeesawPart(params, { colors: COLORS, reference: REFERENCE, units: UNITS });
  }
}

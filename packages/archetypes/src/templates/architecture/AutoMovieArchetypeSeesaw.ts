import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSeesawPart } from "../../internal/templates/seesaw/declareSeesawPart";
import { SEESAW_CONSTANTS } from "../../internal/templates/seesaw/SEESAW_CONSTANTS";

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
  export const COLORS: Readonly<Record<Colored, string>> = SEESAW_CONSTANTS.colors;

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SEESAW_CONSTANTS.units;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = SEESAW_CONSTANTS.reference;

  /** Parameters for declaring a playground seesaw as a reusable part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** Colour overrides. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a playground seesaw as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSeesawPart(params);
  }
}

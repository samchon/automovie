import { VACUUM_CLEANER_REFERENCE } from "../../../internal/templates/vacuumCleaner/VACUUM_CLEANER_REFERENCE";
import { VACUUM_CLEANER_BUILD } from "../../../internal/templates/vacuumCleaner/VACUUM_CLEANER_BUILD";
import { VACUUM_CLEANER_COLORS } from "../../../internal/templates/vacuumCleaner/VACUUM_CLEANER_COLORS";
import { VACUUM_CLEANER_UNITS } from "../../../internal/templates/vacuumCleaner/VACUUM_CLEANER_UNITS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareVacuumCleanerPart } from "../../../internal/templates/vacuumCleaner/declareVacuumCleanerPart";

/** Declares an upright vacuum cleaner. */
export namespace AutoMovieArchetypeVacuumCleaner {
  /** Places and joints. */
  export type Affordance =
    | "floorHead"
    | "grip"
    | "neckHinge"
    | "powerTrigger"
    | "powerTriggerPush"
    | "wheelSpin";

  /** Every measurement. */
  export type Dimension =
    | "headWidth"
    | "headDepth"
    | "headHeight"
    | "wheelDiameter"
    | "wheelWidth"
    | "wandLength"
    | "wandDiameter"
    | "canisterDiameter"
    | "canisterHeight"
    | "handleReach"
    | "handleDiameter"
    | "triggerTravel"
    | "mass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = VACUUM_CLEANER_UNITS;

  /** No measured range; the author states every value. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};

  /** One layout for display and for callers without a measured cleaner. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = VACUUM_CLEANER_REFERENCE;

  /** How a cleaner is made, in shares of the named size. */
  export interface IBuild {
    bevel: number;
    corner: number;
    roofFront: number;
    neckBack: number;
    wheelGap: number;
    wheelEdge: number;
    wheelBevel: number;
    wheelBore: number;
    axle: number;
    axleRoot: number;
    knuckle: number;
    cheek: number;
    canisterLift: number;
    canisterEdge: number;
    canisterBevel: number;
    mountWidth: number;
    mountHeight: number;
    triggerBack: number;
    triggerLength: number;
    triggerWidth: number;
    triggerHeight: number;
    triggerGap: number;
    housingWall: number;
    housingLength: number;
    housingDrop: number;
    lean: number;
  }

  /** The making of a cleaner whose author states none. */
  export const BUILD: Readonly<IBuild> = VACUUM_CLEANER_BUILD;

  /** What of a cleaner has a color of its own. */
  export type Colored = "body" | "dark" | "metal" | "trigger";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = VACUUM_CLEANER_COLORS;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, making, colors and mass of a cleaner. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare an upright cleaner standing on its floor head, the head's front toward `+Z`.
   *
   * @param params What differs from the estimated cleaner.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareVacuumCleanerPart(params);
  }
}

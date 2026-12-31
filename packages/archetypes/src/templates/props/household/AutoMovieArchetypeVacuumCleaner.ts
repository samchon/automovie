import type {
  AutoMovieModelUnit,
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
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    headWidth: "m",
    headDepth: "m",
    headHeight: "m",
    wheelDiameter: "m",
    wheelWidth: "m",
    wandLength: "m",
    wandDiameter: "m",
    canisterDiameter: "m",
    canisterHeight: "m",
    handleReach: "m",
    handleDiameter: "m",
    triggerTravel: "m",
    mass: "kg",
  };

  /** No measured range; the author states every value. */
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};

  /** One layout for display and for callers without a measured cleaner. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    headWidth: 0.3,
    headDepth: 0.22,
    headHeight: 0.08,
    wheelDiameter: 0.09,
    wheelWidth: 0.03,
    wandLength: 0.85,
    wandDiameter: 0.035,
    canisterDiameter: 0.16,
    canisterHeight: 0.32,
    handleReach: 0.15,
    handleDiameter: 0.03,
    triggerTravel: 0.008,
    mass: 5,
  };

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
  export const BUILD: Readonly<IBuild> = {
    bevel: 0.1,
    corner: 0.15,
    roofFront: 0.5,
    neckBack: 0.25,
    wheelGap: 0.1,
    wheelEdge: 0.9,
    wheelBevel: 0.1,
    wheelBore: 0.25,
    axle: 0.2,
    axleRoot: 0.8,
    knuckle: 1.2,
    cheek: 0.5,
    canisterLift: 2,
    canisterEdge: 0.9,
    canisterBevel: 0.05,
    mountWidth: 0.8,
    mountHeight: 0.5,
    triggerBack: 0.25,
    triggerLength: 0.25,
    triggerWidth: 0.5,
    triggerHeight: 2,
    triggerGap: 0.02,
    housingWall: 0.1,
    housingLength: 0.3,
    housingDrop: 2,
    lean: 70,
  };

  /** What of a cleaner has a color of its own. */
  export type Colored = "body" | "dark" | "metal" | "trigger";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#8c2f39",
    dark: "#24272c",
    metal: "#aeb4bb",
    trigger: "#d8d8da",
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareVacuumCleanerPart(params, REFERENCE, BUILD, COLORS, UNITS);
  }
}

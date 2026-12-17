import type {
  IAutoMovieEnvironmentLift,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IBuildingFill } from "../buildings/IBuildingFill";
import type { ILiftCar } from "./ILiftCar";

/**
 * What every stop of a lift has alike, in metres along the lift's axes. Heights
 * count from the stop's floor.
 */
export interface ILiftPlan {
  /** The declaration, whose own numbers are admitted. */
  readonly content: IAutoMovieEnvironmentLift;

  /** The car. */
  readonly car: ILiftCar;

  /** The landing doors about the middle of their foot. */
  readonly doors: IBuildingFill;

  /** What a body passes of them. */
  readonly clear: IBuildingFill.IClear;

  /** What a body passes of them and of the car's doorway together. */
  readonly way: IBuildingFill.IClear;

  /** `Z` of the front wall's inner face. */
  readonly inner: number;

  /** `Z` of its middle, where the landing doors stand. */
  readonly middle: number;

  /** `Z` of its outer face. */
  readonly outer: number;

  /** `Z` of the landing's far edge. */
  readonly end: number;

  /** Least distance between two stops. */
  readonly spacing: number;

  /** The shaft's inner faces, or `null` inside a building. */
  readonly shaft: ILiftPlan.IShaft | null;

  /** The call plate, or `null` for none. */
  readonly call: ILiftPlan.ICall | null;
}
export namespace ILiftPlan {
  /** The inside of a shaft. */
  export interface IShaft {
    /** Least `X`. */
    readonly left: number;

    /** Greatest `X`. */
    readonly right: number;

    /** Least `Z`. */
    readonly back: number;

    /** Height of its floor from the lowest stop; not above zero. */
    readonly bottom: number;

    /** Height of its ceiling from the highest stop. */
    readonly top: number;
  }

  /** A call plate. */
  export interface ICall {
    /** Its model. */
    readonly model: IAutoMovieModel;

    /** Its frame from the stop. */
    readonly frame: IAutoMovieTransform;

    /** What a finger presses, from the stop. */
    readonly press: IAutoMovieTransform;
  }
}

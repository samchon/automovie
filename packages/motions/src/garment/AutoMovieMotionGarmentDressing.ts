import type {
  IAutoMovieGarmentTopology,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGarmentDressing } from "../internal/garment-dressing/prepareGarmentDressing";

/** Continuous material custody during two cuff passages and removal. */
export namespace AutoMovieMotionGarmentDressing {
  export type Owner = "hanger" | "grip" | "wearer";
  export type Limb = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  export interface IMaterial {
    readonly item: string;
    /** Stable material generation for this item. */
    readonly material: string;
    /** World metres and metres per second, in physical particle order. */
    readonly positions: ArrayLike<number>;
    readonly velocities: ArrayLike<number>;
  }

  export interface IAnchor {
    readonly point: IAutoMovieVector3;
    readonly velocity: IAutoMovieVector3;
  }

  export interface ISupport {
    readonly owner: Owner;
    readonly start: number;
    readonly end: number;
    readonly particle: number;
    /** Displayed contact point and its material velocity. */
    readonly read: (t: number) => IAnchor | undefined;
  }

  export interface IPassage {
    readonly limb: Limb;
    readonly opening: string;
    readonly direction: "enter" | "remove";
    /** Start, centre crossing and clearance in seconds. */
    readonly start: number;
    readonly time: number;
    readonly end: number;
    /** Radius of the displayed extremity envelope in metres. */
    readonly radius: number;
    readonly centre: (t: number) => IAutoMovieVector3 | undefined;
  }

  export interface IParams {
    readonly item: string;
    readonly material: string;
    readonly garment: "shirt" | "trousers";
    readonly topology: IAutoMovieGarmentTopology;
    /** Increasing material history keys, in seconds, starting at zero. */
    readonly times: readonly number[];
    /** Read the same independently prepared history throughout transfer. */
    readonly read: (t: number) => IMaterial | undefined;
    /** Entering effectors on which the held history depends, including indirect dependencies. */
    readonly dependencies: readonly Limb[];
    /** Hanger, dressing grip, wearer, removal grip and hanger, in this order. */
    readonly supports: readonly ISupport[];
    readonly passages: readonly IPassage[];
  }

  export interface IFrame extends IMaterial {
    readonly owners: readonly Owner[];
  }

  export interface IPrepared {
    readonly end: number;
    /** Read on the admitted interval, including its last instant. */
    readonly read: (t: number) => IFrame | undefined;
  }

  /**
   * Check the supplied keys and exact events before publishing custody.
   * The reader preserves the trajectory and velocity of the prepared item.
   * Cuff checks cover displayed envelopes at those keys. Keep the limb
   * threading command's wall and entry checks for the rest of the passage.
   */
  export function prepare(
    params: IParams,
  ): IAutoMovieResult<IPrepared, IAutoMovieMotionError, null> {
    return prepareGarmentDressing(params);
  }
}

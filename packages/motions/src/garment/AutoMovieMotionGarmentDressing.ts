import type {
  IAutoMovieGarmentTopology,
  IAutoMovieMotionError,
  IAutoMovieMotionMovementClothDressing,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionGarmentCompiler } from "../compiler/AutoMovieMotionGarmentCompiler";

/** Declares the custody of a soft garment through two cuff passages and removal. */
export namespace AutoMovieMotionGarmentDressing {
  /** Who holds the material. */
  export type Owner = "hanger" | "grip" | "wearer";
  /** The extremity that threads an opening. */
  export type Limb = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  /** The garment's material at one instant. */
  export interface IMaterial {
    readonly item: string;
    /** Stable material generation for this item. */
    readonly material: string;
    /** World metres and metres per second, in physical particle order. */
    readonly positions: ArrayLike<number>;
    readonly velocities: ArrayLike<number>;
  }

  /** A displayed contact point and its velocity. */
  export interface IAnchor {
    readonly point: IAutoMovieVector3;
    readonly velocity: IAutoMovieVector3;
  }

  /** One owner's hold on one particle over an interval. */
  export interface ISupport {
    readonly owner: Owner;
    readonly start: number;
    readonly end: number;
    readonly particle: number;
    /** Displayed contact point and its material velocity. */
    readonly read: (t: number) => IAnchor | undefined;
  }

  /** One limb's passage through one opening. */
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

  /** A prepared material history and the custody to check against it. */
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

  /** The material and its owners at one instant. */
  export interface IFrame extends IMaterial {
    readonly owners: readonly Owner[];
  }

  /** The admitted custody. */
  export interface IPrepared {
    readonly end: number;
    /** Read on the admitted interval, including its last instant. */
    readonly read: (t: number) => IFrame | undefined;
  }

  /**
   * Hand a shirt or trousers from hanger to grip to wearer and back.
   *
   * Given declaration props, each holder names the particle it holds, where it
   * holds it and the film seconds it has the cloth, and each passage names the
   * limb, the opening and the film seconds it reaches, crosses and clears it;
   * the result is the garment's movement. Given a prepared material history,
   * the compiler checks its keys and exact events before publishing custody.
   * The reader preserves the trajectory and velocity of the prepared item. Cuff
   * checks cover displayed envelopes at those keys.
   *
   * @param props The garment, its holders in order and its passages; or a
   *   prepared history with its supports and passages.
   * @returns The garment's movement, or the admitted custody.
   */
  export function prepare(
    props: Omit<IAutoMovieMotionMovementClothDressing, "type">,
  ): IAutoMovieMotionMovementClothDressing;
  export function prepare(
    params: IParams,
  ): IAutoMovieResult<IPrepared, IAutoMovieMotionError, null>;
  export function prepare(
    input: Omit<IAutoMovieMotionMovementClothDressing, "type"> | IParams,
  ):
    | IAutoMovieMotionMovementClothDressing
    | IAutoMovieResult<IPrepared, IAutoMovieMotionError, null> {
    if ("times" in input && "read" in input) return AutoMovieMotionGarmentCompiler.dressing(input);
    return { type: "clothDressing", ...input };
  }
}

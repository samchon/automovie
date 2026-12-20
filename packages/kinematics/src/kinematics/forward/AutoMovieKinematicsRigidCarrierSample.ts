import {
  type IAutoMovieMotionHumanProp,
  type IAutoMovieMotionPlayback,
} from "@automovie/interface";

import type { IRigidCarrier } from "../../internal/rigid-carrier/IRigidCarrier";
import type { IRigidCarrierAdaptable } from "../../internal/rigid-carrier/IRigidCarrierAdaptable";
import type { IRigidCarrierAdapted } from "../../internal/rigid-carrier/IRigidCarrierAdapted";
import type { IRigidCarrierBinding } from "../../internal/rigid-carrier/IRigidCarrierBinding";
import type { IRigidCarrierHold } from "../../internal/rigid-carrier/IRigidCarrierHold";
import type { IRigidCarrierRead } from "../../internal/rigid-carrier/IRigidCarrierRead";
import type { IRigidCarrierSample } from "../../internal/rigid-carrier/IRigidCarrierSample";
import type { RigidCarrierMotion } from "../../internal/rigid-carrier/RigidCarrierMotion";
import type { RigidCarrierPoint } from "../../internal/rigid-carrier/RigidCarrierPoint";
import { adaptRigidCarrier } from "../../internal/rigid-carrier/adaptRigidCarrier";
import { bindRigidCarrier } from "../../internal/rigid-carrier/bindRigidCarrier";
import { playbackRigidCarrier } from "../../internal/rigid-carrier/playbackRigidCarrier";
import { rigidCarrierHolds } from "../../internal/rigid-carrier/rigidCarrierHolds";

/**
 * Carry authored stationary intervals and paired playback across a prop
 * adapter. The declaration belongs to the original root and socket readers.
 */
export namespace AutoMovieKinematicsRigidCarrierSample {
  /** The source clock and all parts are constant on this film interval. */
  export type IHold = IRigidCarrierHold;

  /** An independently callable root and socket reader with one owned clock. */
  export type IBinding = IRigidCarrierBinding;

  /** Same-time outputs from one actual read of an authored carrier. */
  export type IRead = IRigidCarrierRead;

  /** Borrowed dispatch pair, keyed by the root reader's actual identity. */
  export type ISample = IRigidCarrierSample;

  /** An adapter's actual readers, rather than the wrappers' declared types. */
  export type IAdapted = IRigidCarrierAdapted;

  /** A root reader carries the metadata its author published with it. */
  export type ICarrier = IRigidCarrier;

  /** A prop carries the metadata its adapter transferred to it. */
  export type IAdaptable = IRigidCarrierAdaptable;

  /**
   * Publish the producer's actual clock pair, its constant domains and any
   * paired playback.
   */
  export function bind(
    model: object,
    motion: Motion,
    point: Point,
    holds: readonly IHold[],
    playback?: IAutoMovieMotionPlayback<IRead>,
  ): IBinding {
    return bindRigidCarrier(model, motion, point, holds, playback);
  }

  /**
   * The prop with the domains and paired playback of its carrier, transferred
   * only for the actual callback pair from the same model; the prop itself
   * otherwise.
   */
  export function adapt(
    prop: IAutoMovieMotionHumanProp,
    model: object,
    motion?: ((t: number) => unknown) & ICarrier,
    point?: Point,
  ): IAutoMovieMotionHumanProp & IAdaptable {
    return adaptRigidCarrier(prop, model, motion, point);
  }

  /**
   * Read source-authored domains while the adapted prop still owns both
   * readers.
   */
  export function holds(
    prop: IAutoMovieMotionHumanProp & IAdaptable,
  ): readonly IHold[] | undefined {
    return rigidCarrierHolds(prop);
  }

  /**
   * The producer's same-time playback body, when the current prop still owns
   * its exact root and point reader pair. The caller chooses the time.
   */
  export function playback(
    prop: IAutoMovieMotionHumanProp & IAdaptable,
  ): IAutoMovieMotionPlayback<IRead> | undefined {
    return playbackRigidCarrier(prop);
  }

  /**
   * A carrier's world frame at a film time.
   *
   * @param t The film time, seconds.
   * @returns The carrier's rigid world frame.
   */
  export type Motion = RigidCarrierMotion;

  /**
   * A carrier socket's world frame at a film time, with the performance's
   * articulation state composed on the carrier's own movement, as a prop's
   * `point` reads it.
   *
   * @param part The socket's name.
   * @returns The reader of a film time, seconds, and of the articulation state,
   *   each joint's value by name: the socket's world frame.
   */
  export type Point = RigidCarrierPoint;
}

import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { preparePhysicalSpanContactsRecord } from "../../internal/physical-span/preparePhysicalSpanContactsRecord";
import type { IAutoMovieCorePhysicalBinding } from "../constraint/IAutoMovieCorePhysicalBinding";
import type { AutoMovieCorePhysicalSpanPose } from "../dynamics/AutoMovieCorePhysicalSpanPose";
import { AutoMovieCorePhysics } from "../dynamics/AutoMovieCorePhysics";

/** Records the contacts imposed by the body's disturbance response. */
export namespace AutoMovieCorePhysicalSpanContacts {
  /**
   * Prepare the floor-reaction record of a body playing a disturbance response.
   *
   * The body is kinematic, so the response's curves stand in for the solver:
   * each planted foot's share of the pendulum's reaction becomes one contact
   * sample per substep, offset so the shares' centre of pressure is the
   * pivot, and the cache's support wrench is the reaction borne whole.
   *
   * @param settings The simulation's rates and admitted bodies.
   * @param bound The binding: the native geometry and the current recorded span
   *   bindings.
   * @param record Prepared contact-receipt builder for `bound.colliders`.
   * @returns A reader of one substep: the recovery states, the substep's time
   *   and its cache second, and the receipts with their open episodes and this
   *   frame's touched keys.
   */
  export function prepareRecord(
    settings: ISettings,
    bound: Pick<
      IAutoMovieCorePhysicalBinding,
      "ids" | "bones" | "colliders" | "supportWrenches" | "spans" | "segments"
    >,
    record = AutoMovieCorePhysics.prepareRecordPhysicalContact(bound.colliders),
  ): (input: IInput) => void {
    return preparePhysicalSpanContactsRecord(settings, bound, record);
  }

  /** Inputs for one recorded span substep. */
  export interface IInput {
    /** Disturbance recovery states keyed by body. */
    recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;
    /** Current substep time in seconds. */
    t: number;
    /** Cache time of the step the substep belongs to, seconds. */
    completed: number;
    /** Completed solver step. */
    step: number;
    /** Receipt collection that receives recorded samples. */
    contacts: IAutoMovieContactReceipt[];
    /** Open contact receipts. */
    active: IAutoMovieContactReceipt[];
    /** Receipts touched during this frame. */
    found: IAutoMovieContactReceipt[];
  }

  /** The simulation rates and admitted bodies a span reads. */
  export interface ISettings extends Pick<
    IAutoMoviePhysicalSimulationInput.IInput,
    "rate" | "substeps"
  > {
    /** The admitted bodies with their simulation mode. */
    bodies: readonly ISettingsBody[];
  }

  /** An admitted body with its simulation mode. */
  export interface ISettingsBody
    extends
      AutoMovieCorePhysicalSpanPose.IBody,
      Pick<IAutoMoviePhysicalSimulationInput.IBody, "mode"> {}
}

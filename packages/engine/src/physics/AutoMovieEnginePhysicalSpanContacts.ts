import type {
  IAutoMovieContactReceipt,
  IAutoMovieEntry,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalSpanPose } from "./AutoMovieEnginePhysicalSpanPose";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

/** Records the contacts imposed by the body?s disturbance response. */
export namespace AutoMovieEnginePhysicalSpanContacts {
  /**
   * Record the floor's reaction on a body while its disturbance response plays
   * (`AutoMovieEnginePhysicalSpanPose.play`), from the response's curves rather
   * than the solver, the body being kinematic there: each planted foot's share
   * of the pendulum's reaction
   * (`AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample.reaction`,
   * `loads`) as one floor contact sample over the substep, its normal impulse
   * the share of the weight times the substep, at the foot's endpoint moved by
   * the pivot's offset from the shares' weighted endpoint, so the shares'
   * centre of pressure is the pivot; and the cache's support wrench at its
   * instants, the reaction asked and borne whole, horizontal and vertical.
   *
   * @param input The simulation's input, the binding, the recovery states, the
   *   substep's time and its cache second, and the receipts with their open
   *   episodes and this frame's touched keys.
   */
  export function record(input: IInput): void {
    const { bound, settings } = input;
    const dt: number = 1 / (settings.rate * settings.substeps!);
    const floor: IAutoMovieContactReceipt["a"] | undefined = bound.colliders.find(
      (collider: IAutoMovieContactReceipt["a"] | undefined): boolean =>
        collider?.body === "floor",
    );
    if (!floor) return;
    for (const body of settings.bodies) {
      if (body.mode.kind === "kinematic") continue;
      const sample:
        | AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
        | undefined = AutoMovieEnginePhysicalSpanPose.play(
        bound,
        body,
        input.recovery[body.id],
        input.instant,
      );
      if (!sample) continue;
      const bones: string[] = Object.keys(sample.loads);
      const pivot: IAutoMovieVector3 = sample.reaction.point;
      // The shares' weighted endpoint, moved onto the pivot: each share acts
      // at its endpoint carried by the pivot's offset from that mean, so the
      // shares' centre of pressure is the pivot, for any number of limbs.
      const mean: IAutoMovieVector3 = bones.reduce(
        (sum: IAutoMovieVector3, bone: string): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            sum,
            AutoMovieEngineVector3.scale(
              sample.feet[bone]!,
              sample.loads[bone]!,
            ),
          ),
        { x: 0, y: 0, z: 0 },
      );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        pivot,
        mean,
      );
      for (const bone of bones) {
        const share: number = sample.loads[bone]!;
        const collider: IAutoMovieContactReceipt["a"] | undefined =
          bound.colliders.find(
            (
              candidate: IAutoMovieContactReceipt["a"] | undefined,
            ): boolean => candidate?.body === body.id && candidate.bone === bone,
          );
        if (!collider || share <= 0) continue;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          sample.feet[bone]!,
          offset,
        );
        AutoMovieEnginePhysics.recordPhysicalContact({
          a: collider,
          b: floor,
          seconds: input.seconds,
          dt: 1 / settings.rate,
          point,
          normal: { x: 0, y: -1, z: 0 },
          impulse: share * sample.reaction.force.y * dt,
          separation: 0,
          contacts: input.contacts,
          active: input.active,
          found: input.found,
        });
      }
      if (
        Math.round(input.instant * settings.rate * settings.substeps!) %
          settings.substeps! ===
        0
      )
        bound.supportWrenches.push({
          body: body.id,
          seconds: input.step / settings.rate,
          origin: sample.center,
          requested: {
            force: sample.reaction.force,
            torque: AutoMovieEngineVector3.cross(
              AutoMovieEngineVector3.subtract(pivot, sample.center),
              sample.reaction.force,
            ),
          },
          allocated: {
            force: sample.reaction.force,
            torque: AutoMovieEngineVector3.cross(
              AutoMovieEngineVector3.subtract(pivot, sample.center),
              sample.reaction.force,
            ),
          },
          residual: {
            force: { x: 0, y: 0, z: 0 },
            torque: { x: 0, y: 0, z: 0 },
          },
          pointCount: bones.length,
        });
    }
  }

  /** Inputs for one recorded span substep. */
  export interface IInput {
    /** Simulation rates and admitted bodies. */
    settings: ISettings;
    /** Native geometry and current recorded span bindings. */
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "colliders" | "supportWrenches" | "spans" | "segments">;
    /** Disturbance recovery states keyed by body. */
    recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;
    /** Current substep time in seconds. */
    instant: number;
    /** Cache time in seconds. */
    seconds: number;
    /** Completed solver step. */
    step: number;
    /** Receipt collection that receives recorded samples. */
    contacts: IAutoMovieContactReceipt[];
    /** Open contact receipts by key. */
    active: IAutoMovieEntry<string, IAutoMovieContactReceipt>[];
    /** Contact keys touched during this frame. */
    found: string[];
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
      AutoMovieEnginePhysicalSpanPose.IBody,
      Pick<IAutoMoviePhysicalSimulationInput.IBody, "mode"> {}
}

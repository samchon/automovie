import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalSpanPose } from "./AutoMovieEnginePhysicalSpanPose";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";

/** Records the contacts imposed by the body?s disturbance response. */
export namespace AutoMovieEnginePhysicalSpanContacts {
  /**
   * Prepare a world for the record of the floor's reaction on a body while its
   * disturbance response plays
   * (`AutoMovieEnginePhysicalSpanPose.preparePlay`), from the response's curves
   * rather than the solver, the body being kinematic there: each planted foot's share
   * of the pendulum's reaction
   * (`AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample.reaction`,
   * `loads`) as one floor contact sample over the substep, its normal impulse
   * the share of the weight times the substep, at the foot's endpoint moved by
   * the pivot's offset from the shares' weighted endpoint, so the shares'
   * centre of pressure is the pivot; and the cache's support wrench at its
   * instants, the reaction asked and borne whole, horizontal and vertical.
   *
   * @param settings The simulation's rates and admitted bodies.
   * @param bound The binding: the native geometry and the current recorded span
   *   bindings.
   * @returns A reader of one substep: the recovery states, the substep's time
   *   and its cache second, and the receipts with their open episodes and this
   *   frame's touched keys.
   */
  export function prepareRecord(
    settings: ISettings,
    bound: Pick<
      IAutoMovieEnginePhysicalBinding,
      "ids" | "bones" | "colliders" | "supportWrenches" | "spans" | "segments"
    >,
    record = AutoMovieEnginePhysics.prepareRecordPhysicalContact(
      bound.colliders,
    ),
  ): (input: IInput) => void {
    const rate: number = settings.rate;
    const substeps: number = settings.substeps!;
    const dt: number = 1 / (rate * substeps);
    const sampleDuration: number = 1 / rate;
    const floor: number = bound.colliders.findIndex(
      (collider: IAutoMovieContactReceipt["a"] | undefined): boolean =>
        collider?.body === "floor",
    );
    if (floor === -1) return (): void => {};
    const byBody: Map<string, Map<string, number>> = new Map();
    bound.colliders.forEach((collider, handle) => {
      if (collider === undefined) return;
      const { body, bone } = collider;
      let bones: Map<string, number> | undefined = byBody.get(body);
      if (bones === undefined) byBody.set(body, (bones = new Map()));
      if (!bones.has(bone)) bones.set(bone, handle);
    });
    const bodies: readonly IPlayedBody[] = settings.bodies.flatMap(
      (body: ISettingsBody, at: number): IPlayedBody[] => {
        if (body.mode.kind === "kinematic") return [];
        return [
          {
            id: body.id,
            at,
            colliders: byBody.get(body.id),
          },
        ];
      },
    );
    return (input: IInput): void => {
      for (const { id, at, colliders } of bodies) {
        const sample:
          | AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
          | undefined = AutoMovieEnginePhysicalSpanPose.readPlayed(
            bound,
            at,
            input.t,
          );
        if (!sample) continue;
        const bones: string[] = Object.keys(sample.loads);
        const pivot: IAutoMovieVector3 = sample.reaction.point;
        // The loads' weighted endpoint, moved onto the pivot: each load acts
        // at its endpoint carried by the pivot's offset from that mean, so the
        // loads' centre of pressure is the pivot, for any number of limbs.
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
          const load: number = sample.loads[bone]!;
          const collider: number | undefined = colliders?.get(bone);
          if (collider === undefined || load <= 0) continue;
          const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            sample.feet[bone]!,
            offset,
          );
          record(collider, floor, {
            time: input.completed,
            dt: sampleDuration,
            point,
            normal: { x: 0, y: -1, z: 0 },
            impulse: load * sample.reaction.force.y * dt,
            separation: 0,
            contacts: input.contacts,
            active: input.active,
            found: input.found,
          });
        }
        if (Math.round(input.t * rate * substeps) % substeps === 0) {
          const torque: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(pivot, sample.center),
            sample.reaction.force,
          );
          bound.supportWrenches.push({
            body: id,
            time: input.step / rate,
            origin: sample.center,
            requested: {
              force: sample.reaction.force,
              torque,
            },
            allocated: {
              force: sample.reaction.force,
              torque: { ...torque },
            },
            residual: {
              force: { x: 0, y: 0, z: 0 },
              torque: { x: 0, y: 0, z: 0 },
            },
            pointCount: bones.length,
          });
        }
      }
    };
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
      AutoMovieEnginePhysicalSpanPose.IBody,
      Pick<IAutoMoviePhysicalSimulationInput.IBody, "mode"> {}

  /*
   * A body whose response may play, with its own colliders.
   */
  interface IPlayedBody {
    id: string;
    at: number;
    colliders: ReadonlyMap<string, number> | undefined;
  }
}

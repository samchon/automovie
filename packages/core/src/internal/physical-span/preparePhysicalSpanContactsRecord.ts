import type {
  IAutoMovieContactReceipt,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { AutoMovieCorePhysicalSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSpanContacts";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import { prepareRecordPhysicalContact } from "../physical-contact-recording/prepareRecordPhysicalContact";
import { add, cross, scale, subtract } from "../vectors/vector3";
import type { IPhysicalSpanContactsPlayedBody } from "./IPhysicalSpanContactsPlayedBody";
import { readPhysicalSpanPosePlayed } from "./readPhysicalSpanPosePlayed";

export function preparePhysicalSpanContactsRecord(
  settings: AutoMovieCorePhysicalSpanContacts.ISettings,
  bound: Pick<
    IAutoMovieCorePhysicalBinding,
    "ids" | "bones" | "colliders" | "supportWrenches" | "spans" | "segments"
  >,
  record = prepareRecordPhysicalContact(bound.colliders),
): (input: AutoMovieCorePhysicalSpanContacts.IInput) => void {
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
  const bodies: readonly IPhysicalSpanContactsPlayedBody[] = settings.bodies.flatMap(
    (
      body: AutoMovieCorePhysicalSpanContacts.ISettingsBody,
      at: number,
    ): IPhysicalSpanContactsPlayedBody[] => {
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
  return (input: AutoMovieCorePhysicalSpanContacts.IInput): void => {
    for (const { id, at, colliders } of bodies) {
      const sample:
        | AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
        | undefined = readPhysicalSpanPosePlayed(bound, at, input.t);
      if (!sample) continue;
      const bones: string[] = Object.keys(sample.loads);
      const pivot: IAutoMovieVector3 = sample.reaction.point;
      // The loads' weighted endpoint, moved onto the pivot: each load acts
      // at its endpoint carried by the pivot's offset from that mean, so the
      // loads' centre of pressure is the pivot, for any number of limbs.
      const mean: IAutoMovieVector3 = bones.reduce(
        (sum: IAutoMovieVector3, bone: string): IAutoMovieVector3 =>
          add(sum, scale(sample.feet[bone]!, sample.loads[bone]!)),
        { x: 0, y: 0, z: 0 },
      );
      const offset: IAutoMovieVector3 = subtract(pivot, mean);
      for (const bone of bones) {
        const load: number = sample.loads[bone]!;
        const collider: number | undefined = colliders?.get(bone);
        if (collider === undefined || load <= 0) continue;
        const point: IAutoMovieVector3 = add(sample.feet[bone]!, offset);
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
        const torque: IAutoMovieVector3 = cross(
          subtract(pivot, sample.center),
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

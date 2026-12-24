import type {
  IAutoMovieFormationSlot,
  IAutoMovieFormationSlotRecord,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { UP } from "../vectors/vector3/UP";

export function formationSlotRecord(
  formation: IAutoMovieFormationSlotRecord.IFormation,
  slot: number,
  member: IAutoMovieFormationSlotRecord.IMember,
): IAutoMovieFormationSlot {
  return {
    slot,
    node:
      member.actor ??
      `formation:${formation.id}:slot:${String(slot).padStart(6, "0")}`,
    actor: member.actor,
    model: formation.model,
    position: member.position,
    facingDeg: formation.facingDeg,
    rotation:
      member.rotation ??
      AutoMovieGeometryQuaternion.prepareAxisAngle(UP)(formation.facingDeg),
    motionPhase: seededValue(formation.seed, slot, 0x70686173),
  };
}

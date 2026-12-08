import type {
  IAutoMovieFormationSlot,
  IAutoMovieFormationSlotRecord,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";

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
    motionPhase: seededValue(formation.seed, slot, 0x70686173),
  };
}

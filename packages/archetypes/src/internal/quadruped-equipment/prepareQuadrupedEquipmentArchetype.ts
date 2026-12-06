import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedEquipmentPlan } from "./IQuadrupedEquipmentPlan";
import { planQuadrupedEquipmentPack } from "./planQuadrupedEquipmentPack";
import { planQuadrupedEquipmentYoke } from "./planQuadrupedEquipmentYoke";
import { prepareQuadrupedEquipmentPlan } from "./prepareQuadrupedEquipmentPlan";

/** Admit and plan complete authored equipment without mutating a builder. */
export function prepareQuadrupedEquipmentArchetype(
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "poll" | "neckRadius" | "back" | "trunk" | "barrel">,
  params: AutoMovieArchetypeQuadrupedEquipment.IParams,
  archetype: string,
  spheres: readonly AutoMovieArchetypeQuadrupedEquipment.ISphere[] = [],
): IQuadrupedEquipmentPlan {
  const plan: IQuadrupedEquipmentPlan = prepareQuadrupedEquipmentPlan(
    archetype,
    spheres,
  );
  if (params.yoke !== undefined) planQuadrupedEquipmentYoke(plan, rig, params.yoke);
  if (params.pack !== undefined) planQuadrupedEquipmentPack(plan, rig, params.pack);
  return plan;
}

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import { isArchetypeError } from "../seeded-parameters/isArchetypeError";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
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
  errors?: IAutoMovieArchetypeError[],
): IQuadrupedEquipmentPlan {
  const plan: IQuadrupedEquipmentPlan = prepareQuadrupedEquipmentPlan(
    archetype,
    spheres,
    errors,
  );
  const { yoke, pack } = params;
  if (yoke !== undefined)
    prepare(() => planQuadrupedEquipmentYoke(plan, rig, yoke));
  if (pack !== undefined)
    prepare(() => planQuadrupedEquipmentPack(plan, rig, pack));
  return plan;

  function prepare(assembly: () => void): void {
    try {
      assembly();
    } catch (error) {
      if (errors === undefined || !(isArchetypeError(error))) throw error;
      errors.push(error);
    }
  }
}

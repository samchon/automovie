import type { IAutoMovieSolidMeshPlanConstructionRefusal } from "@automovie/interface";

/** Refuse a plan for a cause other than a triangle leaving the partition. */
export function solidMeshPlanRefused(reason: string): IAutoMovieSolidMeshPlanConstructionRefusal {
  return { success: false, type: "construction", reason };
}

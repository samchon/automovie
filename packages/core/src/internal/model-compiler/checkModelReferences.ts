import type { IAutoMovieAffordance } from "@automovie/interface";

import { ARTICULATION_KINDS } from "../affordance-admission/ARTICULATION_KINDS";
import { prepareDependencyPlan } from "../dependency/prepareDependencyPlan";
import type { IModelContext } from "./IModelContext";
import { attemptModel } from "./attemptModel";
import { readModelPart } from "./readModelPart";

/**
 * Refuse a name that no joint, site or part has, a leader or carrier that does
 * not move, and joints that ride or follow one another in a circle.
 *
 * Follows `ResolveReferences` of `mjCEquality` in MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`).
 */
export function checkModelReferences(
  context: IModelContext,
  affordances: readonly IAutoMovieAffordance[],
): void {
  const slots: Map<string, number> = new Map(
    affordances.map(
      ({ id }: IAutoMovieAffordance, i: number): [string, number] => [id, i],
    ),
  );
  for (const affordance of affordances)
    attemptModel(context, "affordance", affordance.id, null, (): void => {
      for (const field of ["rides", "follows"] as const) {
        const id: string | undefined = read(affordance, field);
        if (id !== undefined && !ARTICULATION_KINDS.includes(find(field, id).kind))
          throw new Error(`its ${field} names "${id}", which does not move`);
      }
      for (const field of ["footrests", "handholds"] as const)
        for (const id of Object.values(affordance[field] ?? {}))
          find(field, id);
      if (affordance.materialPart !== undefined)
        readModelPart(context, affordance.materialPart);
    });
  for (const field of ["rides", "follows"] as const) {
    const plan = prepareDependencyPlan(
      affordances.map((affordance: IAutoMovieAffordance): number[] => {
        const slot: number | undefined = slots.get(
          read(affordance, field) ?? "",
        );
        return slot === undefined ? [] : [slot];
      }),
      "declaration",
    );
    if (plan.success) continue;
    for (const { witness } of plan.errors) {
      const ids: string[] = witness.map(
        (i: number): string => affordances[i]!.id,
      );
      attemptModel(context, "articulation", ids[0]!, ids, (): void => {
        throw new Error(`each of these ${field} the next: ${ids.join(", ")}`);
      });
    }
  }

  function find(field: string, id: string): IAutoMovieAffordance {
    const slot: number | undefined = slots.get(id);
    if (slot === undefined)
      throw new Error(
        `its ${field} names "${id}"; the joints and sites are ${[...slots.keys()].join(", ")}`,
      );
    return affordances[slot]!;
  }
}

function read(
  affordance: IAutoMovieAffordance,
  field: "rides" | "follows",
): string | undefined {
  return field === "rides" ? affordance.rides : affordance.follows?.id;
}

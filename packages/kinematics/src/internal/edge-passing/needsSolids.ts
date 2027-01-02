import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Tell whether the staging needs shapes prepared or distances measured.
 *
 * A passage still needs its shape findings. It supplies no distance to enforce,
 * and any resistance to motion belongs to the loose body simulation. A different
 * meeting can still apply to another pair or at another time.
 */
export function needsSolids(
  staging: IAutoMovieResolvedStaging,
  purpose: "prepare" | "measure" = "prepare",
): boolean {
  if (!asksForShapes(staging, purpose)) return false;
  for (const { rig } of staging.bodies)
    for (const link of rig.rig.links)
      if (link.solids.length > 0) return true;
  return false;
}

/** No geometry, including its presence, matters without a consumer. */
function asksForShapes(staging: IAutoMovieResolvedStaging, purpose: "prepare" | "measure"): boolean {
  if (staging.staging.clearance !== null) return true;
  let hasRigRelations: boolean = false;
  for (let i: number = 0; i < staging.bodies.length; ++i) {
    if ((staging.bodies[i]!.rig.rig.relations?.length ?? 0) > 0) {
      hasRigRelations = true;
      break;
    }
  }
  let hasConstraint: boolean = false;
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const { statement, sets }: IAutoMovieResolvedStaging["statements"][number] = staging.statements[i]!;
    if (statement.type === "meeting") {
      if (purpose === "measure" && statement.law.type === "pass") continue;
      return true;
    }
    if (sets.length > 0) return true;
    if (statement.type === "goal" || statement.type === "relation")
      hasConstraint = true;
  }
  return hasRigRelations && hasConstraint;
}

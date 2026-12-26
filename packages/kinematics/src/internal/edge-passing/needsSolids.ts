import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Tell whether a staging can ask for any solid clearance or surface-touch check.
 *
 * Returns `false` when no shared clearance is declared, no rig declares internal
 * solid relations, and no statement asks for a meeting or clearance/inside measure
 * (or when no body carries any solids at all).
 */
export function needsSolids(staging: IAutoMovieResolvedStaging): boolean {
  let hasSolid: boolean = false;
  for (let i: number = 0; i < staging.bodies.length; ++i) {
    const { rig } = staging.bodies[i]!.rig;
    for (let l: number = 0; l < rig.links.length; ++l) {
      if (rig.links[l]!.solids.length > 0) {
        hasSolid = true;
        break;
      }
    }
    if (hasSolid) break;
  }
  if (!hasSolid) return false;
  if (staging.staging.clearance !== null) return true;
  for (let i: number = 0; i < staging.bodies.length; ++i)
    if ((staging.bodies[i]!.rig.rig.relations?.length ?? 0) > 0) return true;
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const resolved = staging.statements[i]!;
    if (resolved.sets.length > 0) return true;
    if (resolved.statement.type === "meeting") return true;
  }
  return false;
}

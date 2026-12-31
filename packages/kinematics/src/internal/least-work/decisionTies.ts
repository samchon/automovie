import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { couplingCoordinates } from "./couplingCoordinates";

/**
 * A released tie can engage again. Read its original condition, slack
 * and catch coordinates even when this leg binds it as an empty sum.
 */
export function decisionTies(
  bodies: IAutoMovieResolvedStaging["bodies"],
): readonly IAutoMovieResolvedPart.IUnknown[] {
  const result: IAutoMovieResolvedPart.IUnknown[] = [];
  for (const [body, { rig }] of bodies.entries()) {
    let needed: Set<number> | undefined;
    for (const tie of rig.couplings) {
      if (tie.type === "loop") continue;
      if (tie.type !== "latch" && !tie.while && !tie.oneWay && !tie.engaged) continue;
      needed ??= new Set();
      for (const index of couplingCoordinates(rig, tie)) needed.add(index);
      if (tie.type !== "latch")
        for (const { coordinate } of tie.while ?? []) needed.add(coordinate);
    }
    if (needed?.size) result.push({ body, root: false, coordinates: Int32Array.from(needed) });
  }
  return result;
}

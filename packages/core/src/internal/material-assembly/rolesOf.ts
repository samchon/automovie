import type { IAutoMovieResolvedAssembly } from "@automovie/interface";

import type { IRoleSpan } from "./IRoleSpan";

/*
 * Fold one build-up's layers into one span per role, in first-seen order.
 */
export function rolesOf(
  assembly: IAutoMovieResolvedAssembly,
): Map<string, IRoleSpan> {
  const roles: Map<string, IRoleSpan> = new Map();
  for (const layer of assembly.layers) {
    const min: number = Math.min(layer.start, layer.end);
    const max: number = Math.max(layer.start, layer.end);
    const previous: IRoleSpan | undefined = roles.get(layer.role);
    if (previous === undefined)
      roles.set(layer.role, { min, max, thickness: layer.thickness });
    else
      roles.set(layer.role, {
        min: Math.min(previous.min, min),
        max: Math.max(previous.max, max),
        thickness: previous.thickness + layer.thickness,
      });
  }
  return roles;
}

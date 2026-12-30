import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentFurnishing,
} from "@automovie/interface";

import { prepareFurnitureMembers } from "./prepareFurnitureMembers";

/** Select pieces before discovering their model uses. Row names are local to their group. */
export function selectFurnishing(
  body: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFurnishing>,
  conflict: (index: number, id: string) => void,
): IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFurnishing> {
  const { absent, pieces, overrides } = body;
  if (!absent?.length || !pieces?.length) return body;
  const declared = new Set<string>();
  const membersOf = prepareFurnitureMembers(body.rows ?? []);
  const dependents = new Map<string, string[]>();
  for (const { id, relation } of pieces) {
    if (declared.has(id)) continue;
    declared.add(id);
    if (overrides && Object.hasOwn(overrides, id) && !membersOf(id).length) continue;
    if (relation.type === "outline") {
      if (typeof relation.of === "string") depend(relation.of, id);
      else for (const target of relation.of) depend(target, id);
    } else if ("piece" in relation) {
      depend(relation.piece, id);
      if (relation.type === "beside" && relation.across !== undefined)
        depend(relation.across, id);
    }
  }
  const omitted = new Set<string>();
  for (const [index, id] of absent.entries()) {
    if (declared.has(id)) conflict(index, id);
    else omitted.add(id);
  }
  // Iteration also visits names added by forward and transitive references.
  for (const id of omitted)
    for (const next of dependents.get(id) ?? []) omitted.add(next);
  return { ...body, pieces: pieces.filter(({ id }) => !omitted.has(id)) };

  function depend(target: string, id: string): void {
    const list = dependents.get(target);
    if (list) list.push(id);
    else dependents.set(target, [id]);
  }
}

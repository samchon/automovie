import type { IAutoMovieAffordance, IAutoMovieCompiledModel, IAutoMovieModelFragment } from "@automovie/interface";

import type { IModelPiece } from "./IModelPiece";

/** Resolve authored elements to every emitted solid before assigning fragments and riding sites. */
export function modelFragments(
  declarations: readonly IAutoMovieModelFragment[], pieces: readonly IModelPiece[],
  sites: readonly IAutoMovieAffordance[],
): IAutoMovieCompiledModel.IFragment[] {
  if (!declarations.length) return [];
  const owners: Map<string, number> = new Map();
  const carried: Map<string, number> = new Map();
  const names: Set<string> = new Set();
  const groups: { id: string; parts: string[]; affordances: string[] }[] = [];
  const elements: Map<string, IModelPiece[]> = new Map();
  for (const piece of pieces) {
    const id: string = piece.element.id;
    const group: IModelPiece[] = elements.get(id) ?? [];
    group.push(piece);
    elements.set(id, group);
  }
  for (const declaration of declarations) {
    const selected: IModelPiece[] = [];
    for (const id of declaration.parts) {
      const group = elements.get(id);
      if (!group) throw new RangeError(`Missing or repeated fracture part ${id}`);
      elements.delete(id);
      selected.push(...group);
    }
    if (!declaration.each) add(declaration.id, selected.map((p) => p.part.id), declaration.sites ?? []);
    else {
      if (declaration.sites?.length) throw new RangeError("Loose solids cannot carry named sites");
      const detached = selected.filter((p) => p.form.loose);
      if (!detached.length) throw new RangeError("No loose solids to detach");
      for (const [i, piece] of detached.entries()) add(JSON.stringify([declaration.id, i]), [piece.part.id], []);
    }
  }
  const remaining: Set<string> = new Set(carried.keys());
  for (const site of sites) {
    remaining.delete(site.id);
    if (!site.parts?.length) continue;
    const group = owners.get(site.parts[0]!);
    if (group !== undefined && site.parts.every((part) => owners.get(part) === group)) assign(site.id, group);
  }
  if (remaining.size) throw new RangeError("Unknown fragment site");
  const children: Map<string, string[]> = new Map();
  for (const { id, rides } of sites) if (rides) {
    const row = children.get(rides) ?? [];
    row.push(id);
    children.set(rides, row);
  }
  for (const [id, group] of carried)
    for (const child of children.get(id) ?? []) assign(child, group);
  return groups;

  function add(id: string, parts: string[], ids: readonly string[]): void {
    if (!id || names.has(id) || !parts.length) throw new RangeError("Invalid fragment identity or parts");
    names.add(id);
    const group = groups.length;
    groups.push({ id, parts, affordances: [] });
    for (const part of parts) owners.set(part, group);
    for (const site of ids) {
      if (carried.has(site)) throw new RangeError(`Repeated fragment site ${site}`);
      assign(site, group);
    }
  }

  function assign(id: string, group: number): void {
    const prior: number | undefined = carried.get(id);
    if (prior === group) return;
    if (prior !== undefined) throw new RangeError(`Ambiguous fragment site ${id}`);
    carried.set(id, group);
    groups[group]!.affordances.push(id);
  }
}

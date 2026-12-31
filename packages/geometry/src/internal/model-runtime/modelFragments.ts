import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelFragment,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import type { IModelPiece } from "./IModelPiece";
import type { ModelIssues } from "./ModelIssues";

interface IPartSolid {
  readonly id: string;
  readonly loose?: boolean;
}

type Piece = IModelPiece | IPartSolid;

/**
 * Resolve authored elements to every emitted solid before assigning fragments and riding
 * sites. What a fragment names wrongly is told, and it breaks off with the rest.
 */
export function modelFragments(
  declarations: readonly IAutoMovieModelFragment[], pieces: readonly Piece[],
  sites: readonly Pick<IAutoMovieModelPlace, "id" | "parts" | "rides">[], issues: ModelIssues, path: (
    node: object,
  ) => readonly (string | number)[],
): IAutoMovieCompiledModel.IFragment[] {
  if (!declarations.length) return [];
  const tell = (
    at: readonly (string | number)[],
    reason: string,
    value: string | null = null,
  ): void =>
    issues.tell("model.fragment", "reference", at, reason, value);
  const known: Set<string> = new Set(sites.map(({ id }) => id));
  const owners: Map<string, number> = new Map();
  const carried: Map<string, number> = new Map();
  const names: Set<string> = new Set();
  const groups: { id: string; parts: string[]; affordances: string[] }[] = [];
  const elements: Map<string, Piece[]> = new Map();
  for (const piece of pieces) {
    const id: string = "element" in piece ? piece.element.id : piece.id;
    const group: Piece[] = elements.get(id) ?? [];
    group.push(piece);
    elements.set(id, group);
  }
  for (const declaration of declarations) {
    const at = path(declaration);
    const selected: Piece[] = [];
    for (const [i, id] of declaration.parts.entries()) {
      const group = elements.get(id);
      if (group) selected.push(...group);
      else if (issues.blocked.has(id))
        issues.collect(issues.lost(id), "model.fragment", [...at, "parts", i]);
      else tell([...at, "parts", i], `Missing or repeated fracture part ${id}`, id);
      elements.delete(id);
    }
    if (!declaration.each)
      add(declaration.id, selected.map((p) => "part" in p ? p.part.id : p.id), declaration.sites ?? [], at);
    else {
      if (declaration.sites?.length)
        tell([...at, "sites"], "Loose solids cannot carry named sites", declaration.id);
      const detached = selected.filter((p) => "form" in p ? p.form.loose : p.loose);
      if (!detached.length)
        tell(at, "No loose solids to detach", declaration.id);
      for (const [i, piece] of detached.entries())
        add(JSON.stringify([declaration.id, i]), ["part" in piece ? piece.part.id : piece.id], [], at);
    }
  }
  for (const site of sites) {
    if (!site.parts?.length) continue;
    const group = owners.get(site.parts[0]!);
    if (
      group !== undefined &&
      site.parts.every((part) => owners.get(part) === group)
    )
      assign(site.id, group);
  }
  const children: Map<string, string[]> = new Map();
  for (const { id, rides } of sites) if (rides) {
    const row = children.get(rides) ?? [];
    row.push(id);
    children.set(rides, row);
  }
  for (const [id, group] of carried)
    for (const child of children.get(id) ?? []) assign(child, group);
  return groups;

  function add(
    id: string,
    parts: string[],
    ids: readonly string[],
    at: readonly (string | number)[],
  ): void {
    if (!id || names.has(id) || !parts.length) {
      tell(at, "Invalid fragment identity or parts", id);
      return;
    }
    names.add(id);
    const group = groups.length;
    groups.push({ id, parts, affordances: [] });
    for (const part of parts) owners.set(part, group);
    for (const [i, site] of ids.entries()) {
      if (!known.has(site))
        tell([...at, "sites", i], "Unknown fragment site", site);
      else if (carried.has(site))
        tell([...at, "sites", i], `Repeated fragment site ${site}`, site);
      else assign(site, group);
    }
  }

  /** The first fragment that carries a site keeps it. */
  function assign(id: string, group: number): void {
    const prior: number | undefined = carried.get(id);
    if (prior === group) return;
    if (prior !== undefined) {
      tell(["fragments"], `Ambiguous fragment site ${id}`, id);
      return;
    }
    carried.set(id, group);
    groups[group]!.affordances.push(id);
  }
}

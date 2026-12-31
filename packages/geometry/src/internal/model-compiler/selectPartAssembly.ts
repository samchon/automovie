import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { holdsChoice } from "../family/holdsChoice";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { setOwnProperty } from "../part-model/setOwnProperty";

type Path = readonly (string | number)[];
type Variant = IAutoMoviePartAssembly.IVariant;

/** Resolve declaration choices before expanding members or looking up a child. */
export function selectPartAssembly(
  assembly: IAutoMoviePartAssembly, choices: Readonly<Record<string, string>>,
  path: Path, issues: ModelIssues, absentUses: Set<string>, absentJoins: Set<string>,
): IAutoMoviePartAssembly {
  const selected: { clause: Variant; at: Path }[] = [];
  function active(when: IAutoMoviePartUse["when"], at: Path): boolean {
    return !when || holdsChoice(choices, when, ({ finding }) => issues.errors.push(finding("model.bind", at)));
  }
  for (const [index, clause] of (assembly.variants ?? []).entries()) {
    const at: Path = [...path, "variants", index];
    if (active(clause.when, at)) selected.push({ clause, at });
  }
  let base: string | undefined;
  let balance = assembly.balance;
  let rig = assembly.rig;
  function conflict(at: Path, name: string): void {
    issues.tell("model.bind", "conflict", [...at, name], "Two active clauses declare the same entry.", name);
  }
  for (const { clause, at } of selected) {
    if (clause.base !== undefined) {
      if (base !== undefined) conflict(at, "base");
      else base = clause.base;
    }
    if (clause.balance !== undefined) {
      if (balance !== undefined) conflict(at, "balance");
      else balance = clause.balance;
    }
    if (clause.rig) {
      if (!rig) rig = clause.rig;
      else {
        const merged = { ...rig };
        for (const [name, entries] of Object.entries(clause.rig)) {
          const previous: unknown = Reflect.get(merged, name);
          if (Array.isArray(previous) && Array.isArray(entries))
            Reflect.set(merged, name, [...previous, ...entries]);
          else if (previous !== undefined) conflict([...at, "rig"], name);
          else setOwnProperty(merged, name, entries);
        }
        rig = merged;
      }
    }
  }
  function named<T>(
    field: string, source: Readonly<Record<string, T>> | undefined,
    get: (clause: Variant) => Readonly<Record<string, T>> | undefined,
    include?: (entry: T, at: Path) => boolean,
  ): Readonly<Record<string, T>> | undefined {
    let result: Record<string, T> | undefined;
    function add(entries: Readonly<Record<string, T>> | undefined, at: Path): void {
      if (!entries) return;
      result ??= {};
      for (const [name, entry] of Object.entries(entries)) {
        if (include && !include(entry, [...at, field, name])) {
          if (field === "uses") absentUses.add(name);
          if (field === "joins") absentJoins.add(name);
          continue;
        }
        if (Object.hasOwn(result, name)) conflict([...at, field], name);
        else setOwnProperty(result, name, entry);
      }
    }
    add(source, path);
    for (const { clause, at } of selected) add(get(clause), at);
    return result;
  }
  function guarded(entry: { readonly when?: IAutoMoviePartUse["when"] }, at: Path): boolean {
    return active(entry.when, at);
  }
  function list<T>(source: readonly T[] | undefined, get: (clause: Variant) => readonly T[] | undefined) {
    const additions = selected.flatMap(({ clause }) => get(clause) ?? []);
    return additions.length ? [...source ?? [], ...additions] : source;
  }
  return {
    ...assembly, base: base ?? assembly.base, variants: undefined, balance, rig,
    uses: named("uses", assembly.uses, (row) => row.uses, guarded) ?? {},
    joins: named("joins", assembly.joins, (row) => row.joins, guarded) ?? {},
    ports: named("ports", assembly.ports, (row) => row.ports, guarded),
    controls: named("controls", assembly.controls, (row) => row.controls, guarded),
    sites: named("sites", assembly.sites, (row) => row.sites, guarded),
    boundaries: named("boundaries", assembly.boundaries, (row) => row.boundaries, guarded),
    bands: named("bands", assembly.bands, (row) => row.bands),
    webs: named("webs", assembly.webs, (row) => row.webs),
    lines: named("lines", assembly.lines, (row) => row.lines),
    lights: named("lights", assembly.lights, (row) => row.lights),
    seams: list(assembly.seams, (row) => row.seams),
    guides: list(assembly.guides, (row) => row.guides),
    outputs: list(assembly.outputs, (row) => row.outputs),
    fragments: list(assembly.fragments, (row) => row.fragments)?.filter((item, index) =>
      active(item.when, [...path, "fragments", index])),
  };
}

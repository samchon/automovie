import type {
  IAutoMovieMaterial,
  IAutoMovieModelOutput,
  IAutoMovieModelPart,
  IAutoMoviePartCoat,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { readSrgbSwatch } from "../color-transfer/srgbColor/readSrgbSwatch";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { partLook } from "../part-model/partLook";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

type Finish = Partial<Pick<IAutoMovieMaterial, "baseColor" | "opacity" | "metallic" | "roughness">>;

interface INode {
  readonly children: Map<string, INode>;
  readonly copies: Map<string, INode[]>;
  occurrence?: IAutoMovieGeometryPartCompiled.IOccurrence;
}

function node(): INode {
  return { children: new Map(), copies: new Map() };
}

/** Apply raw occurrence overrides to fresh display rows only, after physical assembly. */
export function applyPartCoats(
  scopes: readonly {
    readonly path: readonly string[];
    readonly source: readonly (string | number)[];
    readonly coats: NonNullable<IAutoMoviePartUse["coats"]>;
  }[],
  occurrences: IAutoMovieGeometryPartCompiled.IOccurrence[],
  parts: IAutoMovieModelPart[], materials: IAutoMovieMaterial[],
  outputs: readonly IAutoMovieModelOutput[], groups: IAutoMovieGeometryPartCompiled.IDrawingGroup[] | undefined,
  issues: ModelIssues,
): void {
  if (!scopes.length) return;
  const root: INode = node();
  for (const occurrence of occurrences) {
    let parent: INode = root;
    let at: number = 0;
    const source = occurrence.sourcePath;
    for (const label of occurrence.path.slice(1)) {
      while (at < source.length && source[at] !== "uses") ++at;
      const use = source[at + 1];
      const numbered = source[at + 2] === "course" && typeof use === "string" && label.startsWith(use);
      at += 2;
      let child: INode | undefined = parent.children.get(label);
      if (!child) {
        child = node();
        parent.children.set(label, child);
        const bracket: number = label.lastIndexOf("[");
        if (numbered || (bracket > 0 && label.endsWith("]"))) {
          const name: string = numbered ? use : label.slice(0, bracket);
          const list = parent.copies.get(name);
          if (list) list.push(child);
          else parent.copies.set(name, [child]);
        }
      }
      parent = child;
    }
    parent.occurrence = occurrence;
  }
  const edits = new Map<string, Finish>();
  for (const { path, source, coats } of scopes) {
    let start: INode | undefined = root;
    for (const segment of path.slice(1)) start = start?.children.get(segment);
    const local = new Map<string, { priority: string; fields: Finish }[]>();
    for (const [key, raw] of Object.entries(coats)) {
      let targets: INode[] = start ? [start] : [];
      let priority: string = "";
      const names = key === "." ? [] : start?.children.has(key) ? [key] : segments(key);
      for (const label of names) {
        let shared: boolean = false;
        targets = targets.flatMap((parent) => {
          const child = parent.children.get(label);
          if (child) return [child];
          shared = true;
          return parent.copies.get(label) ?? [];
        });
        priority += shared ? "0" : "1";
      }
      const rows = targets.flatMap((target) => target.occurrence?.partIds ?? []);
      if (!rows.length) {
        issues.tell("model.look", "reference", [...source, "coats", key], "Unknown coat target.", key);
        continue;
      }
      const coat: IAutoMoviePartCoat = typeof raw === "string" ? { color: raw } : raw;
      const { color, ...fields } = coat;
      const baseColor = color === undefined ? undefined : readSrgbSwatch(color);
      if (baseColor === null || Object.values(fields).some((v) => v !== undefined && !(v >= 0 && v <= 1))) {
        issues.tell("model.look", "range", [...source, "coats", key],
          "Expected a six-digit swatch and finish factors from zero to one.", key);
        continue;
      }
      const layer = { priority, fields: baseColor ? { ...fields, baseColor } : fields };
      for (const id of rows) {
        const list = local.get(id);
        if (list) list.push(layer);
        else local.set(id, [layer]);
      }
    }
    // More specific outer copy names win before an inner copy name breaks a tie.
    for (const [id, layers] of local) {
      const finish: Finish = {};
      if (layers.length > 1)
        layers.sort((a, b) => compareCodeUnits(a.priority, b.priority));
      for (const layer of layers) Object.assign(finish, layer.fields);
      edits.set(id, Object.assign(finish, edits.get(id)));
    }
  }
  if (!edits.size) return;
  const byId = new Map(materials.map((material, i) => [material.id, i]));
  const driven = new Set(outputs.flatMap(({ to }) => to.type === "material" ? [to.material] : []));
  const changed = new Map<string, string>();
  const shared = new Map<string, string>();
  for (const [index, part] of parts.entries()) {
    const coat = edits.get(part.id);
    if (!coat) continue;
    const at = part.material === null ? undefined : byId.get(part.material);
    const prior = at === undefined ? partLook(coat, issues, []).material : materials[at];
    if (!prior) continue;
    // An output names its dedicated material. Keep that name connected to its driver.
    if (at !== undefined && driven.has(prior.id)) {
      materials[at] = { ...prior, ...coat };
      changed.set(part.id, prior.id);
      continue;
    }
    const key = JSON.stringify(["coat", part.material, coat.baseColor?.hex, coat.roughness, coat.metallic, coat.opacity]);
    let id = shared.get(key);
    if (id === undefined) {
      id = key;
      while (byId.has(id)) id += "_";
      shared.set(key, id);
      byId.set(id, materials.length);
      materials.push({ ...prior, ...coat, id });
    }
    parts[index] = { ...part, material: id };
    changed.set(part.id, id);
  }
  for (const [i, row] of occurrences.entries()) {
    const id = row.partIds.length ? changed.get(row.partIds[0]!) : undefined;
    if (id !== undefined) occurrences[i] = { ...row, material: id };
  }
  if (groups) for (const [i, row] of groups.entries()) {
    const id = changed.get(row.partId);
    if (id !== undefined) groups[i] = { ...row, material: id };
  }
}

/** A slash inside a keyed copy belongs to its key. */
function segments(path: string): string[] {
  const names: string[] = [];
  let start: number = 0;
  let depth: number = 0;
  for (let i: number = 0; i < path.length; ++i) {
    if (path[i] === "[") ++depth;
    else if (path[i] === "]" && depth > 0) --depth;
    else if (path[i] === "/" && depth === 0) {
      names.push(path.slice(start, i));
      start = i + 1;
    }
  }
  names.push(path.slice(start));
  return names;
}

import type { IAutoMovieModelFit, IAutoMovieModelPart, IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { MODEL_FIT_FIELD } from "../model-fields/MODEL_FIT_FIELD";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { contactFitDepth } from "../model-runtime/contactFitDepth";
import { bindLawNode } from "./bindLawNode";
import { prepareLawPaths } from "./prepareLawPaths";

type Feature = IAutoMovieModelProducts.IFeature;
type Path = readonly (string | number)[];

/**
 * Name the parts that each declared fit allows to overlap, and how deep, at rest.
 * No pose is sampled. A declared depth takes the uniform size of its occurrence,
 * while a contact depth is measured on the sized solids.
 *
 * @param admit Takes each pair of parts that a depth covers, in declaration order.
 */
export function resolvePartFits(
  compiled: IAutoMovieGeometryPartCompiled,
  issues: ModelIssues,
  admit?: (first: string, second: string, depth: number, path: Path) => void,
): IAutoMovieModelFit[] {
  const result: IAutoMovieModelFit[] = [];
  let select: ReturnType<typeof prepareLawPaths<Feature>> | undefined;
  let placed: Map<string, IAutoMovieModelPart> | undefined;
  let solids: ReadonlyMap<string, IAutoMovieModelProducts["solids"][string]> | undefined;
  for (const scope of compiled.partLaws ?? [])
    for (const [i, node] of (scope.laws.fits ?? []).entries()) {
      const path: Path = [...scope.source, "fits", i];
      const fit = bindLawNode<IAutoMovieModelFit.IDeclared>(node, MODEL_FIT_FIELD, scope, path, issues);
      if (!fit) continue;
      select ??= prepareLawPaths(compiled.features, (feature) => feature.source.path);
      const groups = fit.parts.map((name, k) => {
        const found = select!(scope.path, name);
        if (!found.length)
          issues.tell("model.fit", "reference", [...path, "parts", k], "No part at this path.", name);
        return found;
      });
      if (groups.some((group) => !group.length)) continue;
      const parts = [...new Set(groups.flat().map(({ partId }) => partId))];
      if (parts.length < 2 || fit.parts.length < 2) {
        issues.tell("model.fit", "range", [...path, "parts"], "A fit needs two distinct parts.");
        continue;
      }
      if (fit.contact) {
        const direction = fit.contact;
        if (fit.parts.length !== 2 || fit.parts[0] === fit.parts[1] || fit.depth !== undefined) {
          issues.tell("model.fit", "range", [...path, "contact"], "Name two different parts and omit depth.");
          continue;
        }
        placed ??= new Map(compiled.model.parts.map((part) => [part.id, part]));
        solids ??= new Map(Object.entries(compiled.solids));
        const left = copies(groups[0]!, fit.parts[0]!, scope.path.length);
        const right = copies(groups[1]!, fit.parts[1]!, scope.path.length);
        if (!left.has("") && !right.has("") &&
            (left.size !== right.size || [...left.keys()].some((key) => !right.has(key)))) {
          issues.tell("model.fit", "reference", [...path, "parts"], "Name the two unrelated copies explicitly.");
          continue;
        }
        for (const key of (left.has("") ? right : left).keys()) {
          const a = left.get(key) ?? left.get("")!;
          const b = right.get(key) ?? right.get("")!;
          const depth = issues.attempt("model.fit", [...path, "contact"], () =>
            contactFitDepth(fit, direction, a[0]!.frame,
              (name) => (name === fit.parts[0] ? a : b).map(({ partId }) => ({ part: placed!.get(partId)! })),
              solids!));
          if (depth === undefined) continue;
          result.push({ parts: [...new Set([...a, ...b].map(({ partId }) => partId))], depth });
          if (admit)
            for (const first of a) for (const second of b)
              if (first.partId !== second.partId) admit(first.partId, second.partId, depth, path);
        }
        continue;
      }
      if (fit.depth !== undefined && (fit.depth < 0 || fit.depth === Infinity)) {
        issues.tell("model.fit", "range", [...path, "depth"], "Expected a nonnegative overlap depth.", fit.depth);
        continue;
      }
      const depth = fit.depth === undefined ? undefined : fit.depth * (scope.scale ?? 1);
      result.push({ parts, ...(depth !== undefined && { depth }) });
      if (depth === undefined || !admit) continue;
      for (let a = 0; a < parts.length; ++a)
        for (let b = a + 1; b < parts.length; ++b) admit(parts[a]!, parts[b]!, depth, path);
    }
  return result;
}

/** Keep all cells of a copy together when measuring its contact plane. */
function copies(rows: readonly Feature[], name: string, start: number): Map<string, Feature[]> {
  const parts = name === "." ? [] : name.split("/");
  const result: Map<string, Feature[]> = new Map();
  for (const row of rows) {
    const path = row.source.path;
    const labels: string[] = [];
    for (const [i, part] of parts.entries()) {
      const label = path[start + i]!;
      if (part !== label && label.startsWith(part + "["))
        labels.push(...path.slice(start, start + i + 1));
    }
    const key = labels.length ? JSON.stringify(labels) : "";
    const list = result.get(key);
    if (list) list.push(row);
    else result.set(key, [row]);
  }
  return result;
}

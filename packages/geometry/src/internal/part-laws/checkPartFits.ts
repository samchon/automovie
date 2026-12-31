import type { IAutoMovieModelFit, IAutoMovieModelPart, IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { weldDistance } from "../mesh-topology/weldDistance";
import { partModelRecord } from "../model-compiler/partModelRecord";
import { MODEL_FIT_FIELD } from "../model-fields/MODEL_FIT_FIELD";
import { prepareRelationApart } from "../model-relation/prepareRelationApart";
import { prepareRelationKinematics } from "../model-relation/prepareRelationKinematics";
import { prepareRelationThings } from "../model-relation/prepareRelationThings";
import { searchRelationWorst } from "../model-relation/searchRelationWorst";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { contactFitDepth } from "../model-runtime/contactFitDepth";
import { modelState } from "../model-runtime/modelState";
import { poseModel } from "../model-runtime/poseModel";
import { bindLawNode } from "./bindLawNode";
import { prepareLawPaths } from "./prepareLawPaths";

type Feature = IAutoMovieModelProducts.IFeature;
type Path = readonly (string | number)[];

/** Keep the allowance fixed while the two solids move through the sampled poses. */
export function checkPartFits(
  compiled: IAutoMovieGeometryPartCompiled,
  issues: ModelIssues,
): IAutoMovieModelProducts["fits"] {
  const result: IAutoMovieModelFit[] = [];
  let select: ReturnType<typeof prepareLawPaths<Feature>> | undefined;
  let placed: Map<string, IAutoMovieModelPart> | undefined;
  let solids: ReadonlyMap<string, IAutoMovieModelProducts["solids"][string]> | undefined;
  let check: ReturnType<typeof prepare> | undefined;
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
          for (const first of a) for (const second of b)
            if (first.partId !== second.partId)
              issues.attempt("model.fit", path, () => (check ??= prepare())(first.partId, second.partId, depth, path));
        }
        continue;
      }
      const depth = fit.depth;
      if (depth !== undefined && (depth < 0 || depth === Infinity)) {
        issues.tell("model.fit", "range", [...path, "depth"], "Expected a nonnegative overlap depth.", depth);
        continue;
      }
      result.push({ parts, ...(depth !== undefined && { depth }) });
      if (depth === undefined) continue;
      const limit = depth;
      for (let a = 0; a < parts.length; ++a)
        for (let b = a + 1; b < parts.length; ++b)
          issues.attempt("model.fit", path, () => (check ??= prepare())(parts[a]!, parts[b]!, limit, path));
    }
  return result;

  function prepare(): (first: string, second: string, depth: number, path: Path) => void {
    const record = partModelRecord(compiled);
    const resolve = prepareRelationThings({
      ...record,
      features: compiled.features.map((f): Feature => ({ ...f, source: { path: [f.partId] } })),
    });
    const reader = prepareRelationKinematics(record, modelState(record), poseModel(record));
    reader.ensureRest();
    return (first, second, depth, path) => {
      const a = resolve(first);
      const b = resolve(second);
      if (reader.fullSweptApart(a, b) > 0) return;
      for (const gap of reader.collectUnread(a, b))
        issues.warn("model.fit", "undecided", path, `The samples cannot cover all travel of ${gap.id}.`,
          gap.id, "Supply a bounded motion for this joint.");
      const all = reader.collectDrivers(a, b);
      const prune = reader.canPrune(all);
      const drivers = prune ? reader.filterActiveDrivers(a, b, all) : all;
      const measure = prepareRelationApart(a, b, -depth);
      const near = weldDistance(depth);
      const worst = searchRelationWorst(drivers, near, (at) => measure(reader.poseOf(at)),
        prune ? (assigned, interior) =>
          -depth - reader.apartLowerBound(a, b, drivers, assigned, interior) : null);
      if (worst && worst.miss.missing > near)
        issues.tell("model.fit", "range", path,
          `${first} and ${second} exceed the fit by ${worst.miss.missing} m at ${JSON.stringify(reader.stateOf(worst.at))}.`,
          worst.miss.missing);
    };
  }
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

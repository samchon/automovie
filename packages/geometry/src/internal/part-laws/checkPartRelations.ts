import type { IAutoMovieModelProducts, IAutoMovieModelRelation } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { partModelRecord } from "../model-compiler/partModelRecord";
import { MODEL_RELATION_FIELD } from "../model-fields/MODEL_RELATION_FIELD";
import { checkModelRelations } from "../model-relation/checkModelRelations";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { bindLawNode } from "./bindLawNode";
import { prepareLawPaths } from "./prepareLawPaths";

type Feature = IAutoMovieModelProducts.IFeature;
type Path = readonly (string | number)[];
type Thing = IAutoMovieModelRelation.Thing;

/** Resolve only the named paths and share one posed search across all active checks. */
export function checkPartRelations(
  compiled: IAutoMovieGeometryPartCompiled,
  issues: ModelIssues,
): IAutoMovieModelProducts["relations"] {
  const rows: IAutoMovieModelRelation[] = [];
  const paths: Path[] = [];
  const order: number[] = [];
  const findings: ModelIssues[] = [];
  const features: Feature[] = [];
  const resolved: Set<string> = new Set();
  let select: ReturnType<typeof prepareLawPaths<Feature>> | undefined;
  for (const scope of compiled.partLaws ?? []) {
    const prefix = scope.path.slice(1);
    for (const [i, node] of (scope.laws.relations ?? []).entries()) {
      const path: Path = [...scope.source, "relations", i];
      const report = new ModelIssues();
      const index = findings.push(report) - 1;
      const row = bindLawNode<IAutoMovieModelRelation>(node, MODEL_RELATION_FIELD, scope, path, report);
      if (!row) continue;
      if (!row.things.length || (row.type === "apart" && !row.from.length) || row.poses?.length === 0) {
        report.tell("model.relation", "missing", path, "A relation needs nonempty targets and pose lists.");
        continue;
      }
      const poses = row.poses?.map((pose) => pose.map(({ joint, at }) => {
        const name = [...prefix, ...joint.split("/")].join(":");
        const control = Object.hasOwn(compiled.controls, name) ? compiled.controls[name] : undefined;
        return { joint: control?.target ?? name, at };
      }));
      const base = { things: row.things.map(thing), ...(poses && { poses }) };
      if (row.type === "apart") rows.push({ ...row, ...base, from: row.from.map(thing) });
      else if (row.type === "above") rows.push({ ...row, ...base });
      else if (row.type === "clear")
        rows.push({ ...row, ...base, ...(row.of !== undefined && { of: part(row.of) }) });
      else rows.push({ ...row, ...base, of: part(row.of) });
      paths.push(path);
      order.push(index);
    }

    function part(name: string): string {
      const key = [...prefix, ...(name === "." ? [] : [name])].join("/") || ".";
      if (!resolved.has(key)) {
        resolved.add(key);
        select ??= prepareLawPaths(compiled.features, (feature) => feature.source.path);
        for (const entry of select(scope.path, name))
          features.push({ ...entry, source: { ...entry.source, path: [key] } });
      }
      return key;
    }

    function thing(value: Thing): Thing {
      if (typeof value === "string") return part(value);
      if ("part" in value) return { ...value, part: part(value.part) };
      return { site: [...prefix, ...value.site.split("/")].join(":") };
    }
  }
  const local = new ModelIssues();
  if (rows.length) local.attempt("model.relation", [], () =>
    checkModelRelations({ ...partModelRecord(compiled), features }, rows, [], local));
  for (const kind of ["errors", "warnings"] as const) {
    for (const fault of local[kind]) {
      const index = fault.segments[1];
      if (typeof index === "number" && paths[index])
        findings[order[index]!]![kind].push({ ...fault, segments: [...paths[index]!, ...fault.segments.slice(2)] });
      else issues[kind].push(fault);
    }
    for (const report of findings) issues[kind].push(...report[kind]);
  }
  return rows;
}

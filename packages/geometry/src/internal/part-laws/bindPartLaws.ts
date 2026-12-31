import type {
  AutoMovieModelUnit,
  IAutoMovieModelAnchor,
  IAutoMovieModelEquation,
  IAutoMovieModelUnknown,
  IAutoMoviePartLaws,
  IAutoMoviePartUse,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import { MODEL_EQUATION_FIELD } from "../model-fields/MODEL_EQUATION_FIELD";
import { MODEL_UNKNOWN_FIELD } from "../model-fields/MODEL_UNKNOWN_FIELD";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { equationRows } from "../model-runtime/equationRows";
import { modelAnchor } from "../model-runtime/modelAnchor";
import { setOwnProperty } from "../part-model/setOwnProperty";
import { solveUnknowns } from "../unknown-measures/solveUnknowns";
import { bindLawNode } from "./bindLawNode";
import { isolatePartMeasures } from "./isolatePartMeasures";
import { isolatePartTurn } from "./isolatePartTurn";
import { orderPartRoots } from "./orderPartRoots";

type Path = readonly (string | number)[];
type Measure = Required<IAutoMovieModelUnknown>;

/** Resolve the occurrence's equations before its descendants read their dimensions. */
export function bindPartLaws<Unit extends string>(
  use: IAutoMoviePartUse,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, Unit>>,
  choices: Readonly<Record<string, string>>,
  source: Path,
  issues: ModelIssues,
): AutoMovieGeometryPartLaws.IBinding<Unit> {
  const local: IAutoMoviePartLaws = use.part.type === "assembly" || use.part.type === "leaf" ? use.part : {};
  const unknowns = use.unknowns ?? local.unknowns;
  const equations = use.equations ?? local.equations;
  if (!unknowns && !equations) return { use, values, units };
  const scope = { values, units, choices };
  const measures: Measure[] = [];
  const paths: Map<string, Path> = new Map();
  const starts: Map<string, number> = new Map();
  const inferred: Map<string, AutoMovieModelUnit> = new Map();
  for (const [i, node] of (unknowns ?? []).entries()) {
    const path = address("unknowns", i);
    const item = bindLawNode<IAutoMovieModelUnknown>(node, MODEL_UNKNOWN_FIELD, scope, path, issues);
    if (!item) continue;
    const { id, min, max } = item;
    if (paths.has(id)) {
      issues.tell("model.bind", "duplicate", [...path, "id"], "Unknown measures need distinct names.", id);
      continue;
    }
    // Subtracting opposite endpoints may overflow the normalized solver interval.
    if (min > max || max - min === Infinity || Math.abs(min) === Infinity || Math.abs(max) === Infinity) {
      issues.tell("model.bind", "range", path, "An unknown needs an ordered interval of representable width.", id);
      continue;
    }
    const start: number = item.start ?? min + (max - min) / 2;
    if (start < min || start > max) {
      issues.tell("model.bind", "range", [...path, "start"], "The start must lie within the unknown's bounds.", start);
      continue;
    }
    measures.push({ id, min, max, start });
    paths.set(id, path);
    starts.set(id, start);
  }

  const rows: IAutoMovieModelEquation[] = [];
  const places: Path[] = [];
  const dependencies: Set<string>[] = [];
  for (const [i, node] of (equations ?? []).entries()) {
    const path = address("equations", i);
    const eq = bindLawNode<IAutoMovieModelEquation>(node, MODEL_EQUATION_FIELD, scope, path, issues);
    if (!eq) continue;
    const reads: Set<string> = new Set();
    const first = issues.attempt("model.bind", path, () =>
      equationRows(eq, (anchor) => place(anchor, starts, reads)));
    if (!first) continue;
    rows.push(eq);
    places.push(path);
    dependencies.push(reads);
  }
  const unresolved = new Set<number>();
  const base = (anchor: IAutoMovieModelAnchor): IAutoMovieTransform => place(anchor, starts, undefined, true);
  const solved = solveUnknowns(measures, rows.length, (i, at) => {
    try {
      return { rows: residual(i, at), reads: dependencies[i]! };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return { rows: null, reads: dependencies[i]! };
    }
  }, (members, indices) => {
    const equations = indices.map((i) => rows[i]!);
    const slide = members.find(({ id }) => inferred.get(id) !== "degrees");
    const turns = members.some(({ id }) => inferred.get(id) === "degrees");
    const roots = !turns ? isolatePartMeasures(members, equations, base)
      : isolatePartTurn(members, equations, base, slide?.id);
    const accepted = roots?.filter((root) => {
      const at: Map<string, number> = new Map(members.map(({ id }, i) => [id, root[i]!]));
      return indices.every((i) => residual(i, at).every((v) => Math.abs(v) <= PLACEMENT_ACCURACY));
    });
    if (!accepted?.length) unresolved.add(indices[0]!);
    if (accepted && accepted.length > 1 && turns && members.length > 1)
      return orderPartRoots(members, accepted);
    return accepted;
  });
  const bound: Record<string, number> = { ...values };
  const dimensions: Record<string, Unit | AutoMovieModelUnit> = { ...units };
  for (const { id, min, max } of measures) {
    const value: number = solved.values.get(id)!;
    setOwnProperty(bound, id, value);
    if (!Object.hasOwn(units, id)) setOwnProperty(dimensions, id, inferred.get(id) ?? "");
    if (min !== max && solved.open.includes(id))
      issues.warn("model.bind", "missing", paths.get(id)!, `No equation determines ${id} uniquely.`, value,
        "Supply an independent equation or fix this dimension.");
  }
  for (const alternative of solved.others)
    issues.warn("model.bind", "range", paths.get(alternative.id)!,
      `Other solutions for ${alternative.id} include ${alternative.values.join(", ")}.`,
      solved.values.get(alternative.id)!, "Narrow the interval to select one solution.");
  for (const [i, row] of rows.entries()) {
    const misses = issues.attempt("model.bind", places[i]!, () => residual(i, solved.values));
    if (!misses) continue;
    const error: number = Math.max(...misses.map(Math.abs));
    if (error > PLACEMENT_ACCURACY)
      issues.tell("model.bind", "undecided", places[i]!,
        `The selected values miss this equation by ${error} ${row.type === "angle" || row.type === "parallel" ? "rad" : "m"}.`, error);
    else if (unresolved.has(i))
      issues.warn("model.bind", "undecided", places[i]!,
        "The bounded solve found a candidate without isolating the nearest solution.", error,
        "Narrow the intervals or separate the coupled constraints.");
  }
  const { unknowns: _unknowns, equations: _equations, part, ...rest } = use;
  return { use: { ...rest, part: consume(part) }, values: bound, units: dimensions };

  function consume(part: IAutoMoviePartUse["part"]): IAutoMoviePartUse["part"] {
    if (part.type !== "assembly" && part.type !== "leaf") return part;
    if (!part.unknowns && !part.equations) return part;
    const { unknowns: _local, equations: _rows, ...plain } = part;
    return plain;
  }

  function address(key: "unknowns" | "equations", index: number): Path {
    return use[key] ? [...source, key, index] : [...source, "part", key, index];
  }

  function residual(i: number, at: ReadonlyMap<string, number>): readonly number[] {
    return equationRows(rows[i]!, (anchor) => place(anchor, at));
  }

  function place(
    anchor: IAutoMovieModelAnchor,
    at: ReadonlyMap<string, number>,
    reads?: Set<string>,
    zero: boolean = false,
  ): IAutoMovieTransform {
    if (reads)
      for (const move of anchor.moves ?? []) {
        const unit: AutoMovieModelUnit = "turn" in move ? "degrees" : "m";
        if (inferred.has(move.by) && inferred.get(move.by) !== unit)
          throw new RangeError(`Incompatible moves for ${move.by}.`);
        inferred.set(move.by, unit);
      }
    return modelAnchor(anchor, unavailable, unavailable, unavailable, undefined, undefined, undefined, (id) => {
      if (zero) return 0;
      const value = at.get(id);
      if (value === undefined) throw new RangeError(`Unknown measure ${id}.`);
      reads?.add(id);
      return value;
    });
  }

  function unavailable(): never {
    throw new RangeError("A binding equation cannot read unplaced parts, bounds or sites.");
  }
}

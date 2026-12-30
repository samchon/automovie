import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDraw,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IModelMeasure } from "./IModelMeasure";
import { modelBound } from "./modelBound";

type Draw = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

interface ISelection {
  readonly draw: Draw;
  readonly inactive: ReadonlySet<string>;
  readonly source: (path: Path) => Path;
}

/** Select constant clauses before resolving choices and preserve each input's authored path. */
export function selectModelClauses(
  draw: Draw,
  errors?: Finding[],
  constants: Map<object, IModelMeasure> = new Map(),
): ISelection {
  const fixed = new Map(Object.entries(draw.fixed ?? {}));
  const limits = new Map(Object.entries(draw.limits ?? {}));
  const constraints = [...(draw.constraints ?? [])];
  const fixedAt: Map<string, number> = new Map();
  const limitAt: Map<string, number> = new Map();
  const rowAt: Map<number, Path> = new Map();
  const inactive: Set<string> = new Set();
  const active: Set<string> = new Set();
  for (const [index, clause] of (draw.clauses ?? []).entries()) {
    const at: Path = ["clauses", index];
    let enabled: number | undefined;
    try {
      enabled = modelBound(clause.enabled, "", constants).value;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      errors?.push(familyFinding("model.draw", "range", [...at, "enabled"], null,
        error.message, "Use a constant, unitless condition that gives zero or one."));
    }
    if (enabled !== 1) {
      if (enabled !== undefined && enabled !== 0)
        errors?.push(familyFinding("model.draw", "range", [...at, "enabled"], enabled,
          "A clause condition must give zero or one.", "Use zero to omit the clause or one to include it."));
      for (const name of Object.keys(clause.fixed ?? {})) inactive.add(name);
      for (const name of Object.keys(clause.limits ?? {})) inactive.add(name);
      continue;
    }
    for (const name of Object.keys(clause.fixed ?? {}).sort(compareCodeUnits)) {
      active.add(name);
      const value: number | undefined = clause.fixed![name];
      if (value === undefined) continue;
      const prior: number | undefined = fixed.get(name);
      if (prior === undefined) {
        fixed.set(name, value);
        fixedAt.set(name, index);
      } else if (prior !== value)
        errors?.push(familyFinding("model.draw", "conflict", [...at, "fixed", name], value,
          "Conflicting authored measurements.", "State the same value or omit the later measurement."));
    }
    for (const name of Object.keys(clause.limits ?? {}).sort(compareCodeUnits)) {
      const limit = clause.limits![name];
      if (limit === undefined) continue;
      active.add(name);
      if (limits.get(name) !== undefined)
        errors?.push(familyFinding("model.draw", "duplicate", [...at, "limits", name], name,
          "Multiple measurement limits.", "Supply one limit for this measurement."));
      else {
        limits.set(name, limit);
        limitAt.set(name, index);
      }
    }
    for (const [row, constraint] of (clause.constraints ?? []).entries()) {
      rowAt.set(constraints.length, [...at, "constraints", row]);
      constraints.push(constraint);
    }
  }
  for (const name of active) inactive.delete(name);
  return {
    draw: {
      ...draw, clauses: undefined, fixed: Object.fromEntries(fixed),
      limits: Object.fromEntries(limits), constraints,
    },
    inactive,
    source,
  };

  function source(path: Path): Path {
    const [field, key] = path;
    if (field === "constraints" && typeof key === "number") {
      const row: Path | undefined = rowAt.get(key);
      return row ? [...row, ...path.slice(2)] : path;
    }
    if (typeof key !== "string") return path;
    const index: number | undefined = field === "fixed" ? fixedAt.get(key)
      : field === "limits" ? limitAt.get(key) : undefined;
    return index === undefined ? path : ["clauses", index, ...path];
  }
}

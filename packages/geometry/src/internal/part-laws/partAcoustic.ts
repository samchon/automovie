import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { ModelIssues } from "../model-runtime/ModelIssues";

/** An impact class describes the whole struck body, independently of its child surfaces. */
export function partAcoustic(
  compiled: IAutoMovieGeometryPartCompiled,
  issues: ModelIssues,
): IAutoMovieModelProducts["acoustic"] {
  const root = compiled.partLaws?.find(({ path, laws }) => path.length === 1 && laws.acoustic !== undefined);
  const value = root?.laws.acoustic;
  if (!root || value === undefined) return compiled.model.acoustic;
  if (typeof value === "string") return value;
  const path = [...root.source, "acoustic"];
  const before: number = issues.errors.length;
  if (value.type === "substance") {
    for (const name of ["youngsModulus", "density", "lossFactor", "contactSeconds", "slenderness"] as const)
      if (value[name] !== undefined) check(value[name], [name]);
  } else {
    if (!value.modes.length)
      issues.tell("model.acoustic", "missing", [...path, "modes"], "A measured spectrum needs at least one mode.");
    for (const [i, mode] of value.modes.entries()) {
      check(mode.hz, ["modes", i, "hz"]);
      check(mode.decaySeconds, ["modes", i, "decaySeconds"]);
      check(mode.gain, ["modes", i, "gain"], true);
    }
    check(value.contactSeconds, ["contactSeconds"]);
  }
  return issues.errors.length === before ? value : undefined;

  function check(number: number, field: readonly (string | number)[], zero: boolean = false): void {
    if (number === Infinity || (zero ? number < 0 : number <= 0))
      issues.tell("model.acoustic", "range", [...path, ...field],
        zero ? "A mode needs a nonnegative gain." : "Expected a positive acoustic parameter.", number);
  }
}

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapePattern,
  IAutoMovieMotionBranch,
} from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { MODEL_PLACE } from "../model-fields/MODEL_PLACE";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { evaluatePartExpression } from "../part-model/evaluatePartExpression";

const fields = {
  length: MODEL_PLACE.metres,
  radius: MODEL_PLACE.metres,
  tip: MODEL_PLACE.metres,
  stiffness: MODEL_PLACE.pascals,
  density: MODEL_PLACE.density,
  leaves: { number: "m2" },
  drag: MODEL_PLACE.ratio,
  damping: MODEL_PLACE.ratio,
} as const;

type Beam = IAutoMovieModelShapePattern.IStem & Partial<Pick<IAutoMovieMotionBranch, "leaves" | "drag">>;

type Scope = Pick<AutoMovieGeometryPartLaws.IScope, "values" | "units" | "beamScale">;
type Path = readonly (string | number)[];

/** A bad measurement leaves the other fields readable and the drawing independent. */
export function bindPartBeam(
  raw: IAutoMovieModelDeclaration.IBind<IAutoMovieMotionBranch, string>,
  scope: Scope, path: Path, issues: ModelIssues,
): IAutoMovieMotionBranch | undefined;
export function bindPartBeam(
  raw: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapePattern.IStem, string>,
  scope: Scope, path: Path, issues: ModelIssues,
): IAutoMovieModelShapePattern.IStem | undefined;
export function bindPartBeam(
  raw: IAutoMovieModelDeclaration.IBind<Beam, string>,
  scope: Scope,
  path: Path,
  issues: ModelIssues,
): Beam | undefined {
  const scale = scope.beamScale ?? 1;
  let measures: Map<object, IModelMeasure> | undefined;
  const result: Partial<Record<keyof Beam, number>> = {};
  const before = issues.errors.length;
  for (const field of Object.keys(raw)) {
    if (!Object.hasOwn(fields, field)) continue;
    const key = field as keyof Beam;
    const entry = raw[key];
    if (entry === undefined) continue;
    const unit = fields[key].number;
    const read = typeof entry === "number" ? entry :
      issues.attempt("model.beams", [...path, key], () => {
        measures ??= new Map();
        return evaluatePartExpression(entry, scope.values, scope.units, unit, measures);
      });
    if (read === undefined) continue;
    const value = unit === "m" ? read * scale : unit === "m2" ? read * scale * scale : read;
    const nonnegative = key === "leaves" || key === "drag";
    // Scaling can overflow a length or erase a positive exposed area.
    if (value < (key === "damping" ? 1 : Infinity) &&
        (value > 0 || (nonnegative && read === 0 && value === 0))) {
      result[key] = value;
      continue;
    }
    issues.tell("model.beams", "range", [...path, key],
      key === "damping" ? "Damping must lie strictly between zero and one." :
        nonnegative ? "Expected a representable nonnegative beam parameter." :
          "Expected a representable positive beam parameter.", Math.abs(read) < Infinity ? read : null);
  }
  const { length, radius, stiffness, density, damping } = result;
  if (issues.errors.length !== before || length === undefined || radius === undefined ||
      stiffness === undefined || density === undefined || damping === undefined) return undefined;
  return { ...result, length, radius, stiffness, density, damping };
}

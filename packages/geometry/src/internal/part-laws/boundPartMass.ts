import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import {
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { MODEL_PLACE } from "../model-fields/MODEL_PLACE";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { bindPartPayload } from "../part-model/bindPartPayload";
import type { IPartLawTree } from "./IPartLawTree";
import { prepareLawPaths } from "./prepareLawPaths";

/** Apply all enclosing lower bounds once to each weighed cell before aggregation. */
export function boundPartMass(
  items: IAutoMovieGeometryPartCompiled.IMassItem[],
  parts: readonly IPartLawTree.IPart[],
  scopes: readonly AutoMovieGeometryPartLaws.IScope[] | undefined,
  issues: ModelIssues,
): void {
  if (!scopes?.some((scope) => scope.laws.correction)) return;
  const select = prepareLawPaths(parts, (part) => part.occurrence);
  const minimum: Map<string, number> = new Map();
  for (const { laws, source, path, values, units } of scopes) {
    if (!laws.correction) continue;
    const at = [...source, "correction"];
    const rule = issues.attempt("model.mass", at, () =>
      bindPartPayload<IAutoMovieModelDeclaration.IMassBound>(laws.correction!, values, units, {}, undefined,
        { fields: { minimum: MODEL_PLACE.kilograms } }));
    if (!rule) continue;
    if (rule.minimum <= 0 || rule.minimum === Infinity || !rule.source.trim()) {
      issues.tell("model.mass", "range", at, "A correction needs a positive mass and a source.", rule.minimum);
      continue;
    }
    for (const { id } of select(path, ".")) minimum.set(id, Math.max(minimum.get(id) ?? 0, rule.minimum));
  }
  for (const [i, item] of items.entries()) {
    const mass = minimum.get(item.partId);
    if (mass === undefined || mass <= item.mass || item.mass <= 0) continue;
    if (Math.max(item.inertia.x, item.inertia.y, item.inertia.z) === Infinity) {
      issues.tell("model.mass", "range", item.path, "The uncorrected inertia overflows.", item.mass);
      continue;
    }
    const ratio = divideMotionKeyFractions(toMotionKeyFraction(mass), toMotionKeyFraction(item.mass));
    const scaled = (v: number): number =>
      roundMotionKeyFraction(multiplyMotionKeyFractions(toMotionKeyFraction(v), ratio));
    const inertia: IAutoMovieVector3 = {
      x: scaled(item.inertia.x), y: scaled(item.inertia.y), z: scaled(item.inertia.z),
    };
    // A corrected principal moment can exceed binary64 even with a representable mass.
    if (Math.max(inertia.x, inertia.y, inertia.z) === Infinity) {
      issues.tell("model.mass", "range", item.path, "The corrected inertia overflows.", mass);
      continue;
    }
    items[i] = { ...item, mass, inertia };
    issues.warn("model.mass", "range", item.path,
      `${item.partId} weighs ${item.mass} kg and takes the declared minimum of ${mass} kg.`, item.mass,
      "State the intended mass or reduce the explicit bound.");
  }
}

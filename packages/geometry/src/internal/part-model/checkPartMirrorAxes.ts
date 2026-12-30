import type { IAutoMovieRigSymmetry, IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { rotateVector } from "../rotation/quaternion";
import { distance, dot, scale, subtract } from "../vectors/vector3";
import type { IAssemblyNames } from "./IAssemblyNames";

/**
 * Check the differential of a stated mirror at rest. Reflection maps the
 * direction of a slide directly and reverses the handedness of a turn.
 * A phase offset may move a parent away from its rest frame, in which case
 * the two rest axes alone cannot establish the child's required sign.
 */
export function checkPartMirrorAxes(
  row: IAutoMovieRigSymmetry,
  joints: ReadonlySet<string>,
  names: IAssemblyNames,
  path: readonly (string | number)[],
  issues: ModelIssues,
  sourceIndices?: readonly number[],
): void {
  if (row.map.type !== "mirror") return;
  const { normal } = row.map;
  const tolerance = weldDistance(1);
  if (Math.abs(dot(normal, normal) - 1) > tolerance) return;
  const pairs = new Map<string, string>();
  const targets = new Set<string>();
  for (const { from, to, of } of row.parts)
    if (of === undefined || of === "coordinate") {
      pairs.set(from, to);
      targets.add(to);
    }
  const values = new Map<string, number>();
  row.values.forEach(({ coordinate }, index) => {
    if (coordinate.axis === undefined) values.set(coordinate.of, index);
  });
  const aligned = new Map<string, boolean>();
  function atRest(id: string | null): boolean {
    if (id === null) return true;
    const known = aligned.get(id);
    if (known !== undefined) return known;
    const image = pairs.get(id) ?? id;
    const source = names.joint(id);
    const target = names.joint(image);
    const index = values.get(id);
    const value = index === undefined ? undefined : row.values[index];
    const holds = source !== null && target !== null &&
      source.home * (value?.factor ?? 1) + (value?.offset ?? 0) === target.home &&
      atRest(names.parent(id));
    aligned.set(id, holds);
    return holds;
  }
  const axes = new Map<string, IAutoMovieVector3>();
  function axis(id: string): IAutoMovieVector3 {
    const known = axes.get(id);
    if (known) return known;
    const direction = rotateVector(names.frame(id).rotation, { x: 0, y: 1, z: 0 });
    axes.set(id, direction);
    return direction;
  }
  for (const id of joints) {
    const joint = names.joint(id);
    const image = pairs.get(id) ?? id;
    // Incomplete permutations and mixed coordinate kinds have separate rig diagnostics.
    if (!joint || names.joint(image)?.kind !== joint.kind || (targets.has(id) && !pairs.has(id))) continue;
    const parent = names.parent(id);
    if ((parent === null ? null : pairs.get(parent) ?? parent) !== names.parent(image) || !atRest(parent)) continue;
    const direction = axis(id);
    const reflected = subtract(direction, scale(normal, 2 * dot(direction, normal)));
    const index = values.get(id);
    const factor = index === undefined ? 1 : row.values[index]!.factor;
    if (distance(reflected, scale(axis(image), joint.kind === "hinge" ? -factor : factor)) <= tolerance)
      continue;
    issues.tell(
      "model.assembly",
      "conflict",
      index === undefined ? [...path, "values"] : [...path, "values", sourceIndices?.[index] ?? index, "factor"],
      `The reflected ${joint.kind} axis of "${id}" does not match "${image}" with factor ${factor}.`,
      id,
    );
  }
}

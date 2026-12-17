import type { IGarmentCoverageRequirement } from "./IGarmentCoverageRequirement";
import type { IGarmentOpening } from "./IGarmentOpening";
import type { IGarmentRegionPlan } from "./IGarmentRegionPlan";
import type { IGarmentShellBinding } from "./IGarmentShellBinding";
import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";
import { insideFraction } from "./insideFraction";

/**
 * Prepare one requirement's evidence from anchors alone.
 *
 * A seam point takes the largest inset of its copies. Insets interpolate
 * linearly along skin edges and across distinct skin triangles, so also along
 * a shell edge held in one skin triangle: such an edge enters the open region
 * exactly when an endpoint inset is positive. Held listed triangles cover the
 * whole region when no boundary edge enters it and every skin point inside is
 * reached. Their covered set can only end at a boundary edge, and each
 * connected part of the region has its largest inset at a point inside.
 *
 * @throws For an inset list of another length or a nonfinite inset.
 */
export function planGarmentRegion(
  requirement: IGarmentCoverageRequirement,
  names: readonly string[],
  bindings: readonly IGarmentShellBinding[],
  topology: IGarmentWearerTopology,
): IGarmentRegionPlan {
  const { name, panels: listed, inside }: IGarmentCoverageRequirement = requirement;
  const { vertices, points, physical, rows, faces, distinct, start }: IGarmentWearerTopology =
    topology;
  if (inside.length !== vertices)
    throw new Error(`Coverage of ${name} needs one inset per wearer vertex.`);
  const field: Float64Array = new Float64Array(points).fill(-Infinity);
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    const value: number = inside[vertex]!;
    if (!Number.isFinite(value))
      throw new Error(`Coverage of ${name} has a nonfinite inset.`);
    const point: number = physical[vertex]!;
    field[point] = Math.max(field[point]!, value);
  }
  const panels: number[] = [];
  names.forEach((shell: string, index: number): void => {
    if (listed.includes(shell)) panels.push(index);
  });

  const uncovered: number[] = [];
  for (let point: number = 0; point < points; ++point)
    if (field[point]! > 0 && start[point + 1]! > start[point]! &&
        !panels.some((shell: number): boolean => bindings[shell]!.reached[point] === 1))
      uncovered.push(rows[point]!);

  /** Inset at an anchored shell vertex. */
  function inset(binding: IGarmentShellBinding, k: number): number {
    const b: number = binding.blends[k]!;
    return field[physical[binding.sources[k]!]!]! * (1 - b) +
      field[physical[binding.partners[k]!]!]! * b;
  }
  const openings: IGarmentOpening[] = [];
  const covered: number[] = [];
  for (const shell of panels) {
    const binding: IGarmentShellBinding = bindings[shell]!;
    const { boundary, borders, triangles, holders, shares }: IGarmentShellBinding = binding;
    borders.forEach((border: boolean, edge: number): void => {
      const from: number = boundary[2 * edge]!;
      const to: number = boundary[2 * edge + 1]!;
      const depth: number = Math.max(inset(binding, from), inset(binding, to));
      if (depth > 0) openings.push({ shell, from, to, inset: depth, border });
    });
    for (let f: number = 0; f < holders.length; ++f) {
      if (holders[f]! < 0 || !(shares[f]! > 0)) continue;
      const fraction: number = insideFraction(
        inset(binding, triangles[3 * f]!),
        inset(binding, triangles[3 * f + 1]!),
        inset(binding, triangles[3 * f + 2]!),
      );
      if (fraction > 0) covered.push(holders[f]!, shares[f]! * fraction);
    }
  }

  const witnesses: number[] = [];
  const required: number[] = [];
  for (let t: number = 0; t < distinct.length; ++t) {
    if (!distinct[t]) continue;
    const a: number = field[faces[3 * t]!]!;
    const b: number = field[faces[3 * t + 1]!]!;
    const c: number = field[faces[3 * t + 2]!]!;
    if (a + b + c > 0) witnesses.push(t);
    const fraction: number = insideFraction(a, b, c);
    if (fraction > 0) required.push(t, fraction);
  }
  return {
    panels,
    missing: !names.some((shell: string): boolean => listed.includes(shell)),
    uncovered,
    openings,
    witnesses,
    required,
    covered,
  };
}

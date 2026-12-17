import type { GarmentWitnessFailure } from "./GarmentWitnessFailure";
import type { IGarmentInterval } from "./IGarmentInterval";
import type { IGarmentOpening } from "./IGarmentOpening";
import type { IGarmentRegionPlan } from "./IGarmentRegionPlan";
import type { IGarmentRegionReport } from "./IGarmentRegionReport";
import type { IGarmentShellReport } from "./IGarmentShellReport";
import type { IGarmentWitness } from "./IGarmentWitness";
import type { IGarmentWitnessHit } from "./IGarmentWitnessHit";
import { isGarmentShellBound } from "./isGarmentShellBound";

/**
 * Measure one requirement in the current pose.
 *
 * Areas weight the prepared fractions by current skin triangle areas. Covered
 * area counts each overlapping layer, so with complete coverage it reaches the
 * required area; a shortfall beyond a relative 1e-9 contradicts the anchor
 * evidence and fails the region. Each witness takes the class of its nearest
 * surface, and tied surfaces of different classes leave it unresolved. A
 * listed panel covers only from the inner side of a triangle aligned with its
 * own skin, and only while no skin encloses the sample.
 */
export function measureGarmentRegion(
  name: string,
  plan: IGarmentRegionPlan,
  shells: readonly IGarmentShellReport[],
  hits: ReadonlyMap<number, IGarmentWitnessHit>,
  skin: ArrayLike<number>,
  corners: Int32Array,
  minimum: number,
): IGarmentRegionReport {
  function point(triangle: number, corner: number): number {
    return 3 * corners[3 * triangle + corner]!;
  }
  function area(triangle: number): number {
    const a: number = point(triangle, 0);
    const b: number = point(triangle, 1);
    const c: number = point(triangle, 2);
    const ux: number = skin[b]! - skin[a]!;
    const uy: number = skin[b + 1]! - skin[a + 1]!;
    const uz: number = skin[b + 2]! - skin[a + 2]!;
    const vx: number = skin[c]! - skin[a]!;
    const vy: number = skin[c + 1]! - skin[a + 1]!;
    const vz: number = skin[c + 2]! - skin[a + 2]!;
    return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) /
      2;
  }
  function sum(pairs: readonly number[]): number {
    let total: number = 0;
    for (let i: number = 0; i < pairs.length; i += 2)
      total += area(pairs[i]!) * pairs[i + 1]!;
    return total;
  }
  const requiredArea: number = sum(plan.required);
  const coveredArea: number = sum(plan.covered);

  const listed: Set<number> = new Set(plan.panels);
  const failures: IGarmentWitness[] = [];
  let covered: number = 0;
  let concealed: number = 0;
  let spacing: number = 0;
  let gap: IGarmentInterval | null = null;
  for (const triangle of plan.witnesses) {
    for (let j: number = 0; j < 3; ++j) {
      const a: number = point(triangle, j);
      const b: number = point(triangle, (j + 1) % 3);
      spacing = Math.max(spacing, Math.hypot(
        skin[b]! - skin[a]!, skin[b + 1]! - skin[a + 1]!, skin[b + 2]! - skin[a + 2]!));
    }
    const hit: IGarmentWitnessHit = hits.get(triangle)!;
    const distance: number | null = hit.distance;
    if (hit.degenerate || distance === null) {
      failures.push({
        triangle,
        type: hit.degenerate ? "unresolved" : "uncovered",
        distance: null,
      });
      continue;
    }
    const kinds: Set<GarmentWitnessFailure | "covered" | "concealed"> = new Set();
    hit.owners.forEach((owner: number, j: number): void => {
      const front: boolean = hit.fronts[j]!;
      kinds.add(
        owner < 0
          ? front
            ? "obstructed"
            : "concealed"
          : !listed.has(owner)
            ? "foreign"
            : !hit.aligned[j]
              ? "reversed"
              : front
                ? "crossed"
                : hit.enclosed
                  ? "buried"
                  : distance < minimum
                    ? "tight"
                    : "covered",
      );
    });
    const kind: GarmentWitnessFailure | "covered" | "concealed" =
      kinds.size === 1 ? [...kinds][0]! : "unresolved";
    if (kind === "covered") {
      ++covered;
      gap = gap === null
        ? { minimum: distance, maximum: distance }
        : { minimum: Math.min(gap.minimum, distance), maximum: Math.max(gap.maximum, distance) };
    } else if (kind === "concealed") ++concealed;
    else failures.push({ triangle, type: kind, distance });
  }

  const success: boolean = !plan.missing &&
    plan.panels.every((shell: number): boolean => isGarmentShellBound(shells[shell]!)) &&
    requiredArea > 0 &&
    plan.witnesses.length > 0 &&
    plan.uncovered.length === 0 &&
    plan.openings.length === 0 &&
    failures.length === 0 &&
    coveredArea >= requiredArea * (1 - 1e-9);
  return {
    name,
    success,
    missing: plan.missing,
    requiredArea,
    coveredArea,
    uncovered: [...plan.uncovered],
    openings: plan.openings.map(
      (opening: IGarmentOpening): IGarmentOpening => ({ ...opening }),
    ),
    witnesses: {
      count: plan.witnesses.length,
      covered,
      concealed,
      spacing,
      gap,
      failures,
    },
  };
}

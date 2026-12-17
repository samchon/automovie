import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieGarmentWearer } from "@automovie/interface";

import type { IUnderwearShell } from "../underwear/IUnderwearShell";
import type { IGarmentCoverageReport } from "./IGarmentCoverageReport";
import type { IGarmentCoverageRequirement } from "./IGarmentCoverageRequirement";
import type { IGarmentCoverageSpecification } from "./IGarmentCoverageSpecification";
import type { IGarmentRegionPlan } from "./IGarmentRegionPlan";
import type { IGarmentRegionReport } from "./IGarmentRegionReport";
import type { IGarmentShellBinding } from "./IGarmentShellBinding";
import type { IGarmentShellReport } from "./IGarmentShellReport";
import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";
import type { IGarmentWitnessHit } from "./IGarmentWitnessHit";
import { bindGarmentShell } from "./bindGarmentShell";
import { isGarmentShellBound } from "./isGarmentShellBound";
import { measureGarmentNormals } from "./measureGarmentNormals";
import { measureGarmentRegion } from "./measureGarmentRegion";
import { measureGarmentShell } from "./measureGarmentShell";
import { planGarmentRegion } from "./planGarmentRegion";
import { prepareGarmentWearerTopology } from "./prepareGarmentWearerTopology";
import { prepareGarmentWitnesses } from "./prepareGarmentWitnesses";

/**
 * Prepare coverage certification of fitted shells on one wearer topology,
 * independently of the producer that fitted them.
 *
 * Preparation reads the wearer's triangles and seam table, each shell's
 * triangles and edge anchors, and each region's insets once. Positions serve
 * only to resolve declared seams, so render copies of one physical point join
 * as the wearer contract requires. The returned reader measures one pose from
 * current skin and shell positions in the wearer's frame, in metres, with the
 * prepared vertex counts.
 *
 * Two kinds of evidence must agree. Anchors prove, exactly and in every pose,
 * that held triangles of a listed panel cover each region without an opening:
 * see `planGarmentRegion`. Each measured vertex must then stay within the
 * standoff of its anchor point, so the drawn layer is the bound one. Witness
 * segments from region triangles check what is drawn in front of the skin,
 * including skin rising through the layer between vertices. They prove only
 * their own segments; the report gives their spacing. A layer met from its
 * inner side also needs no skin enclosing the sample, by the skin's winding
 * number however deep that flesh reaches, or it is buried: see
 * `prepareGarmentWitnesses`.
 *
 * Certification covers only the given regions and positions. Panels joined
 * inside a region report their edges as openings, since no join contract
 * exists. A shell that crosses itself fails only the samples whose nearest
 * surface the crossing changes. Shell self-contact and self-intersection
 * elsewhere, opacity, swept contact between poses, elastic support and drape
 * need separate evidence.
 *
 * Preparation indexes every distinct skin triangle once, and the reader keeps
 * that index to refit it to each measured skin.
 *
 * @throws For malformed wearer positions, triangles, seams, region insets or
 *   standoff, and for measured skin positions or shell lists of another size,
 *   separated seam aliases or nonfinite skin.
 */
export function prepareGarmentCoverage(
  wearer: IAutoMovieGarmentWearer,
  shells: readonly IUnderwearShell[],
  specification: IGarmentCoverageSpecification,
): (
  skin: ArrayLike<number>,
  layers: readonly ArrayLike<number>[],
) => IGarmentCoverageReport {
  const { positions, indices, physicalVertices }: IAutoMovieGarmentWearer = wearer;
  const topology: IGarmentWearerTopology =
    prepareGarmentWearerTopology(positions, indices, physicalVertices);
  const { vertices, physical, corners }: IGarmentWearerTopology = topology;
  const copies: number[] = [];
  if (topology.points < vertices)
    for (let row: number = 0; row < vertices; ++row) {
      const first: number = topology.rows[physical[row]!]!;
      if (row !== first) copies.push(3 * row, 3 * first);
    }
  const { requirements, standoff }: IGarmentCoverageSpecification = specification;
  if (!(Number.isFinite(standoff.maximum) && standoff.minimum >= 0 &&
      standoff.minimum < standoff.maximum))
    throw new Error("Garment standoff needs 0 <= minimum < maximum < infinity.");
  const names: string[] = shells.map(
    (shell: IUnderwearShell): string => shell.name,
  );
  const bindings: IGarmentShellBinding[] = shells.map(
    (shell: IUnderwearShell): IGarmentShellBinding =>
      bindGarmentShell(shell, topology),
  );
  const plans: IGarmentRegionPlan[] = requirements.map(
    (requirement: IGarmentCoverageRequirement): IGarmentRegionPlan =>
      planGarmentRegion(requirement, names, bindings, topology),
  );
  const labels: string[] = requirements.map(
    (requirement: IGarmentCoverageRequirement): string => requirement.name,
  );
  const samples: number[] = [
    ...new Set(plans.flatMap((plan: IGarmentRegionPlan): number[] => plan.witnesses)),
  ].sort((a: number, b: number): number => a - b);
  const cast: ReturnType<typeof prepareGarmentWitnesses> =
    prepareGarmentWitnesses(topology, positions, samples, standoff.maximum);

  return (
    skin: ArrayLike<number>,
    layers: readonly ArrayLike<number>[],
  ): IGarmentCoverageReport => {
    if (skin.length !== 3 * vertices)
      throw new Error("Measured skin needs the prepared vertex count.");
    for (let i: number = 0; i < skin.length; ++i)
      if (!Number.isFinite(skin[i]))
        throw new Error("Nonfinite measured skin position.");
    if (layers.length !== bindings.length)
      throw new Error("Measure one position list per prepared shell.");
    // The neutral fan is valid only while each declared split still
    // represents one point. Ask Core about unequal tuples only.
    for (let i: number = 0; i < copies.length; i += 2) {
      const a: number = copies[i]!;
      const b: number = copies[i + 1]!;
      if (
        skin[a] === skin[b] &&
        skin[a +
        1] === skin[b +
        1] &&
        skin[a +
        2] === skin[b +
        2]
      )
        continue;
      const cells: readonly number[] = AutoMovieCoreMath.weldMeshVertices([
        skin[a]!,
        skin[a + 1]!,
        skin[a + 2]!,
        skin[b]!,
        skin[b + 1]!,
        skin[b + 2]!,
      ]).vertices;
      if (cells[0] !== cells[1])
        throw new Error("Posed garment seam aliases disagree.");
    }
    const normals: Float64Array = measureGarmentNormals(skin, topology);
    const reports: IGarmentShellReport[] = bindings.map(
      (binding: IGarmentShellBinding, shell: number): IGarmentShellReport =>
        measureGarmentShell(
          binding,
          names[shell]!,
          skin,
          physical,
          normals,
          layers[shell]!,
          standoff,
        ),
    );
    const found: IGarmentWitnessHit[] = cast(
      skin,
      normals,
      bindings.map(
        (
          binding: IGarmentShellBinding,
          shell: number,
        ): IGarmentShellBinding | null =>
          reports[shell]!.malformed ? null : binding,
      ),
      layers,
    );
    const hits: Map<number, IGarmentWitnessHit> = new Map(
      samples.map((triangle: number, i: number): [number, IGarmentWitnessHit] =>
        [triangle, found[i]!]));
    const regions: IGarmentRegionReport[] = plans.map(
      (plan: IGarmentRegionPlan, region: number): IGarmentRegionReport =>
        measureGarmentRegion(
          labels[region]!,
          plan,
          reports,
          hits,
          skin,
          corners,
          standoff.minimum,
        ),
    );
    return {
      success: regions.length > 0 &&
        regions.every((region: IGarmentRegionReport): boolean => region.success) &&
        reports.every(isGarmentShellBound),
      shells: reports,
      regions,
    };
  };
}

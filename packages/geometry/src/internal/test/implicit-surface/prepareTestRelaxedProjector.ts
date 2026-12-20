import type { AutoMovieGeometryImplicitSkinning } from "../../../skinning/AutoMovieGeometryImplicitSkinning";
import type { IImplicitProjector } from "../../implicit-surface/IImplicitProjector";
import type { IImplicitRegionIndex } from "../../implicit-surface/IImplicitRegionIndex";
import { packImplicitProjection } from "../../implicit-surface/packImplicitProjection";
import { prepareImplicitRegionIndex } from "../../implicit-surface/prepareImplicitRegionIndex";
import { prepareImplicitRegions } from "../../implicit-surface/prepareImplicitRegions";
import type { IImplicitRegionRings } from "./IImplicitRegionRings";
import { prepareImplicitRelaxation } from "./prepareImplicitRelaxation";
import { prepareTestImplicitRings } from "./prepareTestImplicitRings";

/**
 * Apply the experimental patch relaxation to real Newton exits. Keep it in
 * tests while its improved deep flexion still costs crossings in other poses.
 */
export function prepareTestRelaxedProjector(
  input: AutoMovieGeometryImplicitSkinning.IContactInput,
  index: IImplicitRegionIndex = prepareImplicitRegionIndex(input),
): IImplicitProjector {
  const projector: IImplicitProjector = prepareImplicitRegions(input, index).instantiate();
  const ringsOf: ReturnType<typeof prepareTestImplicitRings> =
    prepareTestImplicitRings(input, index);
  type Relaxation = ReturnType<typeof prepareImplicitRelaxation>;
  const relaxations: (Relaxation | null | undefined)[] = new Array(input.regions.length);
  return { ...projector, project };

  function project(
    positions: ArrayLike<number>,
  ): AutoMovieGeometryImplicitSkinning.IProjection {
    const moved: number[] = [];
    const displacement: number[] = [];
    const regionMoved: number[] = [];
    const regionShifts: number[] = [];
    const regionReach: number[] = [];
    let self: number = -1;
    let partners: readonly number[] = [];

    projector.forEachShift(positions, collect);
    flush();
    return packImplicitProjection(moved, displacement);

    function collect(
      vertex: number,
      dx: number,
      dy: number,
      dz: number,
      region: number,
      budget: number,
      candidates: readonly number[],
    ): void {
      if (region !== self) {
        flush();
        self = region;
        partners = candidates;
      }
      regionMoved.push(vertex);
      regionShifts.push(dx, dy, dz);
      regionReach.push(budget);
    }

    /** Half the geodesic to the nearest partner seam, as in the projector. */
    function seamLimit(vertex: number): number {
      let limit: number = Infinity;
      for (const r of partners) {
        const distances: Map<number, number> | null = index.geodesicToPartner(self, r);
        if (distances !== null)
          limit = Math.min(limit, 0.5 * (distances.get(vertex) ?? Infinity));
      }
      return limit;
    }

    function flush(): void {
      if (regionMoved.length === 0) return;
      let relax: Relaxation | null | undefined = relaxations[self];
      if (relax === undefined) {
        const rings: IImplicitRegionRings | null = ringsOf(self);
        relax = rings === null ? null : prepareImplicitRelaxation(rings);
        relaxations[self] = relax;
      }
      if (relax === null) {
        for (const vertex of regionMoved) moved.push(vertex);
        for (const shift of regionShifts) displacement.push(shift);
      } else
        relax(
          positions,
          regionMoved,
          regionShifts,
          regionReach,
          seamLimit,
          moved,
          displacement,
        );
      regionMoved.length = 0;
      regionShifts.length = 0;
      regionReach.length = 0;
    }
  }
}

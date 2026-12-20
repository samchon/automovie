import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentStretchSet,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { GarmentCoverageMask } from "./GarmentCoverageMask";
import { garmentProjection } from "./garmentProjection";
import { garmentRegionPlanes } from "./garmentRegionPlanes";

/**
 * Select material points on the neutral triangles, then integrate their
 * posed area. Subtract every certified panel before assigning any residual
 * area to unresolved projections, irrespective of layer order.
 */
export function measureDressingCoverage(
  wearer: IAutoMovieModelProducts["wearer"],
  skin: ArrayLike<number>,
  layers: readonly IAutoMovieGarmentStretchFit.ILayer[],
  buffers: readonly ArrayLike<number>[],
  coverage: IAutoMovieGarmentStretchSet.ICoverage,
  selected?: ReadonlySet<number>,
  covered?: (triangle: number, layer: string) => void,
): IAutoMovieGarmentStretchFit.IReport {
  const { minimum, maximum } = coverage.standoff;
  function triangle(positions: ArrayLike<number>, indices: ArrayLike<number>, at: number): number[] {
    const values: number[] = [];
    for (let j: number = 0; j < 3; ++j) {
      const offset: number = 3 * indices[at + j]!;
      values.push(positions[offset]!, positions[offset + 1]!, positions[offset + 2]!);
    }
    return values;
  }
  function measure(region: IAutoMovieGarmentStretchSet.IRegion): IAutoMovieGarmentStretchFit.IRegion {
    const name: string = region.name;
    function refuse(reason: string): IAutoMovieGarmentStretchFit.IRegion {
      return { name, success: false, required: 0, uncovered: 0, unresolved: 0, reason };
    }
    if (!(minimum >= 0 && maximum >= minimum && Number.isFinite(maximum))) return refuse("Invalid standoff.");
    if (skin.length !== wearer.positions.length || layers.length !== buffers.length) return refuse("Incompatible draw buffers.");
    const eligible: number[] = [];
    for (const [i, layer] of layers.entries()) if (region.by.includes(layer.name)) eligible.push(i);
    if (!eligible.length) return refuse("No layer covers the requested region.");
    let required: number = 0;
    let uncovered: number = 0;
    let unresolved: number = 0;
    const indices: ArrayLike<number> = wearer.indices;
    for (let i: number = 0; i < indices.length; i += 3) {
      if (selected && !selected.has(indices[i]!) && !selected.has(indices[i + 1]!) && !selected.has(indices[i + 2]!)) continue;
      const neutral: number[] = triangle(wearer.positions, indices, i);
      const remaining: GarmentCoverageMask = new GarmentCoverageMask();
      const patches: GarmentCoverageMask[] = [];
      for (const part of region.parts) {
        const planes: ReturnType<typeof garmentRegionPlanes> = garmentRegionPlanes(wearer.joints, neutral, part);
        if (!planes) return refuse("Missing or incompatible region landmarks.");
        const patch: GarmentCoverageMask = remaining.take(planes);
        if (!patch.empty()) patches.push(patch);
      }
      if (!patches.length) continue;
      const face: number[] = triangle(skin, indices, i);
      const x: number = face[3]! - face[0]!;
      const y: number = face[4]! - face[1]!;
      const z: number = face[5]! - face[2]!;
      const u: number = face[6]! - face[0]!;
      const v: number = face[7]! - face[1]!;
      const w: number = face[8]! - face[2]!;
      const area: number = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2;
      if (!(area > 0 && Number.isFinite(area))) return refuse("Degenerate posed skin face.");
      for (const patch of patches) required += area * patch.fraction();
      const pending: NonNullable<ReturnType<typeof garmentProjection>>[] = [];
      for (const layer of eligible) {
        const triangles: readonly number[] = layers[layer]!.indices;
        for (let j: number = 0; j < triangles.length; j += 3) {
          if (patches.every((patch: GarmentCoverageMask): boolean => patch.empty())) break;
          const cloth: number[] = triangle(buffers[layer]!, triangles, j);
          if (!cloth.every(Number.isFinite)) return refuse("Nonfinite garment triangle.");
          if (outside(face, cloth, maximum)) continue;
          const projection: ReturnType<typeof garmentProjection> = garmentProjection(face, cloth, coverage.standoff);
          if (projection === null) continue;
          if (!projection.certain) pending.push(projection);
          else for (const patch of patches)
            if (!patch.take(projection.planes).empty()) covered?.(i / 3, layers[layer]!.name);
        }
      }
      for (const patch of patches) {
        for (const projection of pending) {
          const uncertain: GarmentCoverageMask = patch.take(projection.planes);
          if (!uncertain.empty()) {
            const amount: number = area * uncertain.fraction();
            if (!(amount > 0)) return refuse("Unrepresentable unresolved area.");
            unresolved += amount;
          }
        }
        if (!patch.empty()) {
          const amount: number = area * patch.fraction();
          if (!(amount > 0)) return refuse("Unrepresentable uncovered area.");
          uncovered += amount;
        }
      }
    }
    if (!(required > 0 && Number.isFinite(required))) return refuse("No measurable required area.");
    return { name, success: uncovered === 0 && unresolved === 0, required, uncovered, unresolved, reason: null };
  }
  const regions: IAutoMovieGarmentStretchFit.IRegion[] = coverage.regions.map(measure);
  return { regions, success: regions.every((region: IAutoMovieGarmentStretchFit.IRegion): boolean => region.success) };
}

/** A projection no longer than the standoff cannot span a larger axis gap. */
function outside(face: readonly number[], cloth: readonly number[], maximum: number): boolean {
  for (let i: number = 0; i < 3; ++i) {
    const a: number = Math.min(face[i]!, face[i + 3]!, face[i + 6]!);
    const b: number = Math.max(face[i]!, face[i + 3]!, face[i + 6]!);
    const c: number = Math.min(cloth[i]!, cloth[i + 3]!, cloth[i + 6]!);
    const d: number = Math.max(cloth[i]!, cloth[i + 3]!, cloth[i + 6]!);
    if (c - b > maximum || a - d > maximum) return true;
  }
  return false;
}

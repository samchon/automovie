import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentStretchSet,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { GarmentCoverageMask } from "./GarmentCoverageMask";
import { garmentProjection } from "./garmentProjection";
import { garmentRegionPlanes } from "./garmentRegionPlanes";
import { prepareWearerCleftDepth } from "./prepareWearerCleftDepth";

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
  function triangle(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    at: number,
  ): number[] {
    const values: number[] = [];
    for (let j: number = 0; j < 3; ++j) {
      const offset: number = 3 * indices[at + j]!;
      values.push(
        positions[offset]!,
        positions[offset + 1]!,
        positions[offset + 2]!,
      );
    }
    return values;
  }
  const prepared = new Map<number, IAutoMovieMeshQueryHierarchy<IClothFace>>();
  let cleftDepthQuery: ((face: readonly number[]) => number) | undefined;
  function cleftDepth(face: readonly number[]): number {
    cleftDepthQuery ??=
      prepareWearerCleftDepth(skin, wearer.indices, wearer.joints);
    return cleftDepthQuery(face);
  }
  function panel(
    layer: number,
  ): IAutoMovieMeshQueryHierarchy<IClothFace> | null {
    const known = prepared.get(layer);
    if (known) return known;
    const triangles = layers[layer]!.indices;
    const entries: IClothFace[] = [];
    for (let j = 0; j < triangles.length; j += 3) {
      const cloth = triangle(buffers[layer]!, triangles, j);
      // Detects float32 conversion overflow in the garment draw buffer.
      for (let k = 0; k < 9; ++k)
        if (Math.abs(cloth[k]!) === Infinity) return null;
      const { low, high } = box(cloth);
      entries.push({
        cloth,
        low,
        high,
        ordinal: j,
        centre: low.map((lo, k) => lo / 2 + high[k]! / 2),
      });
    }
    const hierarchy = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
      entries,
    );
    prepared.set(layer, hierarchy);
    return hierarchy;
  }
  function measure(
    region: IAutoMovieGarmentStretchSet.IRegion,
  ): IAutoMovieGarmentStretchFit.IRegion {
    const name: string = region.name;
    function refuse(reason: string): IAutoMovieGarmentStretchFit.IRegion {
      return {
        name,
        success: false,
        required: 0,
        uncovered: 0,
        unresolved: 0,
        reason,
      };
    }
    if (minimum < 0 || maximum < minimum || maximum === Infinity)
      return refuse("Invalid standoff.");
    if (
      skin.length !== wearer.positions.length ||
      layers.length !== buffers.length
    )
      return refuse("Incompatible draw buffers.");
    const eligible: number[] = [];
    for (const [i, layer] of layers.entries())
      if (
      region.by.includes(layer.name)
    )
      eligible.push(i);
    if (!eligible.length)
      return refuse("No layer covers the requested region.");
    let required: number = 0;
    let uncovered: number = 0;
    let unresolved: number = 0;
    const indices: ArrayLike<number> = wearer.indices;
    for (let i: number = 0; i < indices.length; i += 3) {
      if (
        selected &&
        !selected.has(indices[i]!) &&
        !selected.has(indices[i + 1]!) &&
        !selected.has(indices[i + 2]!)
      )
        continue;
      const neutral: number[] = triangle(wearer.positions, indices, i);
      const remaining: GarmentCoverageMask = new GarmentCoverageMask();
      const patches: GarmentCoverageMask[] = [];
      for (const part of region.parts) {
        const planes: ReturnType<typeof garmentRegionPlanes> = garmentRegionPlanes(
          wearer.joints,
          neutral,
          part,
        );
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
      const area: number = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) /
        2;
      // Detects arithmetic overflow in the posed triangle area.
      if (area <= 0 || area === Infinity)
        return refuse("Degenerate posed skin face.");
      for (const patch of patches) required += area * patch.fraction();
      const pending: NonNullable<ReturnType<typeof garmentProjection>>[] = [];
      const bounds = box(face);
      for (const layer of eligible) {
        const root = panel(layer);
        if (!root) return refuse("Nonfinite garment triangle.");
        for (const { cloth } of candidates(root, bounds, maximum)) {
          if (
            patches.every((patch: GarmentCoverageMask): boolean => patch.empty())
          )
            break;
          const projection: ReturnType<typeof garmentProjection> = garmentProjection(
            face,
            cloth,
            coverage.standoff,
          );
          if (projection === null) continue;
          if (projection.possible) pending.push(projection);
          for (const patch of patches)
            if (!patch.take(projection.planes).empty())
              covered?.(i / 3, layers[layer]!.name);
        }
      }
      // If any patch remains uncovered at the strict standoff slab, measure the
      // local transverse taut-membrane concavity depth d_cleft >= 0 so taut
      // opaque cloth bridging a genuine anatomical valley (intermammary or
      // gluteal cleft) is evaluated in [minimum, maximum + d_cleft], while
      // convex and flat surfaces keep d_cleft === 0 unchanged.
      if (patches.some(
        (patch: GarmentCoverageMask): boolean => !patch.empty(),
      )) {
        const extra: number = cleftDepth(face);
        if (extra > 0) {
          const limit: number = maximum + extra;
          const range: IAutoMovieGarmentStretchSet.ICoverage["standoff"] = {
            minimum,
            maximum: limit,
          };
          for (const layer of eligible) {
            const root = panel(layer);
            if (!root) return refuse("Nonfinite garment triangle.");
            for (const { cloth } of candidates(root, bounds, limit)) {
              if (
                patches.every((patch: GarmentCoverageMask): boolean => patch.empty())
              )
                break;
              const projection: ReturnType<typeof garmentProjection> = garmentProjection(
                face,
                cloth,
                range,
              );
              if (projection === null) continue;
              if (projection.possible) pending.push(projection);
              for (const patch of patches)
                if (!patch.take(projection.planes).empty())
                  covered?.(i / 3, layers[layer]!.name);
            }
          }
        }
      }
      for (const patch of patches) {
        for (const projection of pending) {
          const uncertain: GarmentCoverageMask = patch.take(
            projection.possible!,
          );
          if (!uncertain.empty()) {
            const amount: number = area * uncertain.fraction();
            if (!(amount >
              0))
              return refuse("Unrepresentable unresolved area.");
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
    // Detects arithmetic overflow in the integrated required area.
    if (required <= 0 || required === Infinity)
      return refuse("No measurable required area.");
    return {
      name,
      success: uncovered === 0 && unresolved === 0,
      required,
      uncovered,
      unresolved,
      reason: null,
    };
  }
  const regions: IAutoMovieGarmentStretchFit.IRegion[] = coverage.regions.map(
    measure,
  );
  return {
    regions,
    success: regions.every(
      (region: IAutoMovieGarmentStretchFit.IRegion): boolean => region.success,
    ),
  };
}

interface IClothFace extends IAutoMovieMeshQueryHierarchy.IEntry {
  ordinal: number;
  cloth: number[];
}

type Box = Pick<IClothFace, "low" | "high">;

function box(xyz: number[]): Box {
  return {
    low: [0, 1, 2].map((i) => Math.min(xyz[i]!, xyz[i + 3]!, xyz[i + 6]!)),
    high: [0, 1, 2].map((i) => Math.max(xyz[i]!, xyz[i + 3]!, xyz[i + 6]!)),
  };
}

/** Cull a whole branch by the same closed standoff as one face, then
 * preserve declaration order for the first layer claiming a patch. */
function candidates(
  root: IAutoMovieMeshQueryHierarchy<IClothFace>, skin: Box, maximum: number,
): IClothFace[] {
  function near(other: Box): boolean {
    for (let i = 0; i < 3; ++i)
      if (
        other.low[i]! - skin.high[i]! > maximum ||
        skin.low[i]! - other.high[i]! > maximum
      )
        return false;
    return true;
  }
  const found: IClothFace[] = [];
  const pending = [root];
  while (pending.length) {
    const node = pending.pop()!;
    if (!near(node)) continue;
    if (node.type === "branch") pending.push(node.left, node.right);
    else for (const face of node.triangles) if (near(face)) found.push(face);
  }
  return found.sort((a, b) => a.ordinal - b.ordinal);
}

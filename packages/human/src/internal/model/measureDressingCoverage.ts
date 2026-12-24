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
import { prepareHollowDepth } from "./prepareHollowDepth";

/**
 * Select material points on the neutral triangles, then integrate their
 * posed area. Subtract every certified panel before assigning any residual
 * area to unresolved projections, irrespective of layer order.
 *
 * Skin that no cloth reaches within the standoff may lie in a hollow that taut
 * cloth bridges. There the cloth may stand off by the depth of the hollow more.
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
  /** The depth of a hollow in the skin on which these layers rest. */
  function hollow(
    roots: readonly IAutoMovieMeshQueryHierarchy<IClothFace>[],
  ): (face: readonly number[]) => number {
    const worn: number[] = [];
    for (let i: number = 0; i < skin.length; i += 3) {
      const at: number[] = [skin[i]!, skin[i + 1]!, skin[i + 2]!];
      if (roots.some((root): boolean => touches(root, { low: at, high: at }, maximum)))
        worn.push(...at);
    }
    return prepareHollowDepth(worn);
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
    let depth: ReturnType<typeof prepareHollowDepth> | undefined;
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
        if (!planes)
          return refuse(
            "The wearer has no way between the joints " +
              part.bounds
                .map(({ from, to }) => `${from.join(" + ")} and ${to.join(" + ")}`)
                .join(", ") +
              ".",
          );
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
      if (patches.some(
        (patch: GarmentCoverageMask): boolean => !patch.empty(),
      )) {
        const roots: IAutoMovieMeshQueryHierarchy<IClothFace>[] = [];
        for (const layer of eligible) {
          const root = panel(layer);
          if (!root) return refuse("Nonfinite garment triangle.");
          roots.push(root);
        }
        depth ??= hollow(roots);
        const extra: number = depth(face);
        if (extra > 0) {
          const range: IAutoMovieGarmentStretchSet.ICoverage["standoff"] = {
            minimum,
            maximum: maximum + extra,
          };
          for (const [at, layer] of eligible.entries())
            for (const { cloth } of candidates(roots[at]!, bounds, range.maximum)) {
              if (
                patches.every((patch: GarmentCoverageMask): boolean => patch.empty())
              )
                break;
              // Across a hollow, cloth that shows its inside covers another
              // limb.
              if (facing(face, cloth) <= 0) continue;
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

/** Whether two boxes come within a distance along every axis. */
function near(a: Box, b: Box, maximum: number): boolean {
  for (let i: number = 0; i < 3; ++i)
    if (a.low[i]! - b.high[i]! > maximum || b.low[i]! - a.high[i]! > maximum)
      return false;
  return true;
}

/** Whether any cloth face comes within the standoff of a box. */
function touches(
  root: IAutoMovieMeshQueryHierarchy<IClothFace>, skin: Box, maximum: number,
): boolean {
  if (!near(root, skin, maximum)) return false;
  return root.type === "branch"
    ? touches(root.left, skin, maximum) || touches(root.right, skin, maximum)
    : root.triangles.some((face): boolean => near(face, skin, maximum));
}

/** Positive where two faces look the same way. */
function facing(a: readonly number[], b: readonly number[]): number {
  const [m, n] = [a, b].map((face): number[] => {
    const u: number[] = [0, 1, 2].map((k) => face[3 + k]! - face[k]!);
    const v: number[] = [0, 1, 2].map((k) => face[6 + k]! - face[k]!);
    return [
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    ];
  }) as [number[], number[]];
  return m[0]! * n[0]! + m[1]! * n[1]! + m[2]! * n[2]!;
}

/** Cull a whole branch by the same closed standoff as one face, then
 * preserve declaration order for the first layer claiming a patch. */
function candidates(
  root: IAutoMovieMeshQueryHierarchy<IClothFace>, skin: Box, maximum: number,
): IClothFace[] {
  const found: IClothFace[] = [];
  const pending = [root];
  while (pending.length) {
    const node = pending.pop()!;
    if (!near(node, skin, maximum)) continue;
    if (node.type === "branch") pending.push(node.left, node.right);
    else
      for (const face of node.triangles)
        if (near(face, skin, maximum)) found.push(face);
  }
  return found.sort((a, b) => a.ordinal - b.ordinal);
}

import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentStretchFit,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { GarmentCoverageMask } from "./GarmentCoverageMask";
import { garmentProjection } from "./garmentProjection";
import { garmentProjectionGrid } from "./garmentProjectionGrid";
import { garmentRegionPlanes } from "./garmentRegionPlanes";
import { prepareGarmentBounds } from "./prepareGarmentBounds";
import { prepareHollowDepth } from "./prepareHollowDepth";
import { readGarmentGap } from "./readGarmentGap";
import { sideOfGarmentBound } from "./sideOfGarmentBound";

/**
 * Prepare a binding-owned coverage reader that clips neutral triangles into
 * ordered rational patch templates once per region and clones those mutable
 * masks for each posed evaluation.
 *
 * Invalid-bound findings remain positioned at the exact triangle where they
 * occur so earlier posed failures still report in original order, and every
 * posed projection and hollow-depth check runs fresh against the posed skin
 * and draw buffers.
 */
export function prepareDressingCoverage(
  wearer: IAutoMovieModelProducts["wearer"],
  layers: readonly IAutoMovieGarmentStretchFit.ILayer[],
  coverage: IAutoMovieGarmentCoverage,
  selected?: ReadonlySet<number>,
): (
  skin: ArrayLike<number>,
  buffers: readonly ArrayLike<number>[],
  covered?: (triangle: number, layer: string) => void,
  bare?: Describe,
) => IAutoMovieGarmentStretchFit.IReport {
  const { minimum, maximum } = coverage.standoff;
  const indices: ArrayLike<number> = wearer.indices;
  const range: IAutoMovieGarmentCoverage["standoff"] = { minimum, maximum };
  const regions: IRegion[] = coverage.regions.map(
    (region): IRegion => ({
      region,
      eligible: layers.flatMap(({ name }, i) =>
        region.by.includes(name) ? [i] : [],
      ),
      entries: [],
    }),
  );
  let ready: boolean = false;
  // Keep the topology only for panels a valid coverage request reaches.
  const baseHierarchies: (IAutoMovieMeshQueryHierarchy<IBaseClothFace> | undefined)[] = [];

  /** Defer the neutral sweep until a valid draw asks for a covered region. */
  function prepareNeutral(): void {
    const active = regions.filter(({ eligible }) => eligible.length).map(
      ({ region, entries }) => ({
        entries,
        parts: region.parts.map((part) => {
          const bounds: ReturnType<typeof prepareGarmentBounds> = prepareGarmentBounds(
            wearer.joints,
            part,
          );
          return { part, bounds, sides: (bounds ?? []).map(sideOfGarmentBound) };
        }),
        failed: false,
      }),
    );
    for (let i: number = 0; i < indices.length; i += 3) {
      if (
        selected &&
        !selected.has(indices[i]!) &&
        !selected.has(indices[i + 1]!) &&
        !selected.has(indices[i + 2]!)
      )
        continue;
      const neutral: number[] = triangle(wearer.positions, indices, i);
      let grid: bigint[] | undefined;
      for (const work of active) {
        if (work.failed) continue;
        const remaining: GarmentCoverageMask = new GarmentCoverageMask();
        const patches: IPatch[] = [];
        for (const { part, bounds, sides } of work.parts) {
          if (!bounds) {
            const reason: string =
              "The wearer has no way between the joints " +
              part.bounds
                .map(({ from, to }) => `${from.join(" + ")} and ${to.join(" + ")}`)
                .join(", ") +
              ".";
            work.entries.push({ type: "invalid", reason });
            work.failed = true;
            break;
          }
          // Only a bound that runs through the triangle, or too near to a corner to tell, cuts it.
          const placed: (-1 | 0 | 1)[] = sides.map((side) => side(neutral));
          if (remaining.empty() || placed.includes(-1)) continue;
          const near: typeof bounds = bounds.filter(
            (_, at) => placed[at] === 0,
          );
          if (near.length)
            grid ??=
              AutoMovieGeometryBinary64Operations.finiteBinary64Grid([...neutral, 1]);
          const mask: GarmentCoverageMask =
            remaining.take(
              near.length
                ? garmentRegionPlanes(wearer.joints, neutral, part, near, grid)!
                : [],
            );
          if (!mask.empty()) patches.push({ mask, fraction: mask.fraction() });
        }
        if (!work.failed && patches.length)
          work.entries.push({ type: "patches", offset: i, patches });
      }
      if (active.every((work) => work.failed)) break;
    }
    ready = true;
  }

  return (
    skin: ArrayLike<number>,
    buffers: readonly ArrayLike<number>[],
    covered?: (triangle: number, layer: string) => void,
    bare?: Describe,
  ): IAutoMovieGarmentStretchFit.IReport => {
    const prepared = new Map<number, IAutoMovieMeshQueryHierarchy<IClothFace> | null>();
    const depths = new Map<string, ReturnType<typeof prepareHollowDepth>>();
    /** The depth of a hollow in the skin on which these layers rest. */
    function hollow(
      roots: readonly IAutoMovieMeshQueryHierarchy<IClothFace>[],
    ): (face: readonly number[]) => number {
      // An empty panel has no support. Reject distant rows using the same
      // closed differences as near(), without expanding rounded bounds.
      let low: number = Infinity;
      let high: number = -Infinity;
      for (const root of roots) {
        low = Math.min(low, root.low[0]!);
        high = Math.max(high, root.high[0]!);
      }
      if (low > high) return () => 0;
      const worn: number[] = [];
      const at: number[] = [0, 0, 0];
      const point: Box = { low: at, high: at };
      const weights = new Float64Array(3);
      const pending: IAutoMovieMeshQueryHierarchy<IClothFace>[] = [];
      for (let i: number = 0; i < skin.length; i += 3) {
        const x: number = skin[i]!;
        if (low - x > maximum || x - high > maximum) continue;
        at[0] = x;
        at[1] = skin[i + 1]!;
        at[2] = skin[i + 2]!;
        for (const root of roots)
          if (touches(root, point, maximum, pending, weights)) {
            worn.push(x, at[1]!, at[2]!);
            break;
          }
      }
      return prepareHollowDepth(worn);
    }
    function panel(
      layer: number,
    ): IAutoMovieMeshQueryHierarchy<IClothFace> | null {
      const known = prepared.get(layer);
      if (known !== undefined) return known;
      const triangles = layers[layer]!.indices;
      if (triangles.length === 0) {
        const empty = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy<IClothFace>(
          [],
        );
        prepared.set(layer, empty);
        return empty;
      }
      const buf = buffers[layer]!;
      let base: IAutoMovieMeshQueryHierarchy<IBaseClothFace> | undefined = baseHierarchies[layer];
      let first: number[][] | undefined;
      if (base === undefined) {
        base = buildBaseHierarchy(layers[layer]!.positions, triangles);
        if (!base) {
          // The first draw supplies a split when the neutral mesh has none.
          // Keep its corners only through this refit.
          first = [];
          base = buildBaseHierarchy(buf, triangles, first);
          if (!base) {
            prepared.set(layer, null);
            return null;
          }
        }
        baseHierarchies[layer] = base;
      }
      let invalid: boolean = false;
      const hierarchy: IAutoMovieMeshQueryHierarchy<IClothFace> =
        AutoMovieGeometryMeshQueryHierarchyOperations.refitMeshQueryHierarchy(
          base,
          (entry): IClothFace => {
            const { ordinal } = entry;
            if (first) return { ...entry, cloth: first[ordinal / 3]! };
            const cloth: number[] = triangle(buf, triangles, ordinal);
            // A drawn coordinate can overflow on conversion to Float32.
            for (let k: number = 0; k < 9; ++k)
              if (Math.abs(cloth[k]!) === Infinity) invalid = true;
            const { low, high } = box(cloth);
            return {
              cloth,
              low,
              high,
              ordinal,
              centre: low.map((lo, k) => lo / 2 + high[k]! / 2),
            };
          },
        );
      const result = invalid ? null : hierarchy;
      prepared.set(layer, result);
      return result;
    }
    function measure(
      { region, eligible, entries }: IRegion,
      index: number,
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
      if (!eligible.length)
        return refuse("No layer covers the requested region.");
      // Regions under the same layers rest on the same skin.
      const worn: string = eligible.join();
      let required: number = 0;
      let uncovered: number = 0;
      let unresolved: number = 0;
      let worst: IUncovered | undefined;
      let boundary: IBoundary | undefined;
      if (!ready) prepareNeutral();
      for (const entry of entries) {
        if (entry.type === "invalid") return refuse(entry.reason);
        const i: number = entry.offset;
        const patches: GarmentCoverageMask[] = entry.patches.map(
          ({ mask }): GarmentCoverageMask => mask.clone(),
        );
        const face: number[] = triangle(skin, indices, i);
        const x: number = face[3]! - face[0]!;
        const y: number = face[4]! - face[1]!;
        const z: number = face[5]! - face[2]!;
        const u: number = face[6]! - face[0]!;
        const v: number = face[7]! - face[1]!;
        const w: number = face[8]! - face[2]!;
        const area: number =
          AutoMovieGeometryMath.hypot(y * w - z * v, z * u - x * w, x * v - y * u) /
            2;
        // Detects arithmetic overflow in the posed triangle area.
        if (area <= 0 || area === Infinity)
          return refuse("Degenerate posed skin face.");
        for (const patch of entry.patches) required += area * patch.fraction;
        const pending: IPossible[] = [];
        let direct: Project | undefined;
        const bounds = box(face);
        for (const layer of eligible) {
          const root = panel(layer);
          if (!root) return refuse("Nonfinite garment triangle.");
          for (const candidate of candidates(root, bounds, maximum)) {
            if (
              patches.every((patch: GarmentCoverageMask): boolean => patch.empty())
            )
              break;
            direct ??= garmentProjection(face, range);
            const projection: ReturnType<Project> = direct(
              candidate.cloth,
              () => gridOf(candidate),
            );
            if (projection === null) continue;
            if (projection.possible)
              pending.push({
                planes: projection.possible, layer, panel: candidate.ordinal / 3,
                limit: range.maximum,
              });
            for (const patch of patches)
              if (!patch.take(projection.planes).empty())
                covered?.(i / 3, layers[layer]!.name);
          }
        }
        let extra: number = 0;
        if (patches.some(
          (patch: GarmentCoverageMask): boolean => !patch.empty(),
        )) {
          const roots: IAutoMovieMeshQueryHierarchy<IClothFace>[] = [];
          for (const layer of eligible) {
            const root = panel(layer);
            if (!root) return refuse("Nonfinite garment triangle.");
            roots.push(root);
          }
          let depth: ReturnType<typeof prepareHollowDepth> | undefined = depths.get(
            worn,
          );
          if (!depth) depths.set(worn, depth = hollow(roots));
          extra = depth(face);
          if (extra > 0) {
            const range: IAutoMovieGarmentCoverage["standoff"] = {
              minimum,
              maximum: maximum + extra,
            };
            let bridge: Project | undefined;
            for (const [at, layer] of eligible.entries())
              for (
                const candidate of
                candidates(roots[at]!, bounds, range.maximum)
              ) {
                if (
                  patches.every((patch: GarmentCoverageMask): boolean => patch.empty())
                )
                  break;
                // Across a hollow, cloth that shows its inside covers another
                // limb.
                if (facing(face, candidate.cloth) <= 0) continue;
                bridge ??= garmentProjection(face, range);
                const projection: ReturnType<Project> = bridge(
                  candidate.cloth,
                  () => gridOf(candidate),
                );
                if (projection === null) continue;
                if (projection.possible)
                  pending.push({
                    planes: projection.possible, layer, panel: candidate.ordinal / 3,
                    limit: range.maximum,
                  });
                for (const patch of patches)
                  if (!patch.take(projection.planes).empty())
                    covered?.(i / 3, layers[layer]!.name);
              }
          }
        }
        const before: number = uncovered;
        for (const patch of patches) {
          for (const projection of pending) {
            const uncertain: GarmentCoverageMask = patch.take(
              projection.planes,
            );
            if (!uncertain.empty()) {
              const amount: number = area * uncertain.fraction();
              if (!(amount > 0)) return refuse("Unrepresentable unresolved area.");
              unresolved += amount;
              // Later panels may certify a strip. Only describe what survived
              // all direct and hollow cuts, separately from a proven gap.
              if (bare && amount > (boundary?.amount ?? 0)) {
                const { layer, panel, limit } = projection;
                boundary = { amount, triangle: i / 3, depth: extra, layer, panel, limit };
              }
            }
          }
          if (!patch.empty()) {
            const amount: number = area * patch.fraction();
            if (amount > 0) uncovered += amount;
            else return refuse("Unrepresentable uncovered area.");
          }
        }
        if (uncovered - before > (worst?.amount ?? 0))
          worst =
            { face, amount: uncovered - before, triangle: i / 3, depth: extra, required: entry.patches, patches };
      }
      // Detects arithmetic overflow in the integrated required area.
      if (required <= 0 || required === Infinity)
        return refuse("No measurable required area.");
      const detail = boundary
        ? ` Largest unresolved strip of ${boundary.amount} square metres on skin triangle ${boundary.triangle} ` +
          `against ${layers[boundary.layer]!.name} triangle ${boundary.panel} between the inner and outer ` +
          `cuts for standoff [${minimum}, ${boundary.limit}] m.`
        : "";
      if (boundary && !worst) bare?.(index, boundary.triangle, boundary.depth, detail.trim());
      return {
        name,
        success: uncovered === 0 && unresolved === 0,
        required,
        uncovered,
        unresolved,
        reason: null,
        ...(worst && { bare: tellBare(index, worst, eligible, detail) }),
      };
    }
    /** Where the skin is uncovered, and the nearest of the cloths that should cover it. */
    function tellBare(
      index: number,
      worst: IUncovered,
      eligible: readonly number[],
      detail: string,
    ): IAutoMovieGarmentStretchFit.IBare {
      // Every eligible panel was refitted before this face was judged.
      const { face, triangle, depth } = worst;
      const panels = eligible.map((id) => prepared.get(id)!);
      const bridge = depth > 0 ? maximum + depth : 0;
      const middle = readGarmentGap(face, panels, bridge);
      const { at: [x, y, z], gap } = middle;
      if (bare) {
        const missed = worst.patches.some((patch) => patch.containsCentre());
        const centre: string = missed
          ? "in the uncovered area"
          : worst.required.some(({ mask }) => mask.containsCentre())
            ? "in the required area outside the uncovered part"
            : "outside the required area";
        const rows: number[] = [
          indices[3 * triangle]!,
          indices[3 * triangle + 1]!,
          indices[3 * triangle + 2]!,
        ];
        const chosen: number = selected
          ? rows.filter((row) => selected.has(row)).length
          : 3;
        function describe({ panel, layer }: ReturnType<typeof readGarmentGap>): string {
          if (!panel) return "No nearby cloth face on the normal.";
          const outward = facing(face, panel.cloth) > 0;
          const limit = outward ? maximum + depth : maximum;
          return `${layers[eligible[layer]!]!.name} triangle ${panel.ordinal / 3} faces ${outward ? "out" : "in"} with a limit of ${limit} m.`;
        }
        // Keep the declared centre measurement. When the centre misses
        // the uncovered part, give one point on that part as well.
        let sample = "";
        if (!missed) {
          const weights = worst.patches.find((patch) => !patch.empty())!.interior();
          const point = readGarmentGap(face, panels, bridge, weights);
          const distance = point.gap === null ? "" : ` signed cloth gap ${point.gap} m.`;
          sample = ` Uncovered sample at (${point.at.join(", ")}) m.${distance} ${describe(point)}`;
        }
        bare(index, triangle, depth,
          `Skin triangle ${triangle}, standoff [${minimum}, ${maximum}] m, ` +
          `hollow depth ${depth} m, maximum for outward-facing cloth ${maximum + depth} m. ` +
          `Rows ${rows.join(", ")} (${chosen} selected), ${worst.amount} square metres uncovered. ` +
          `The triangle centre is ${centre}. ${describe(middle)}${sample}${detail}`);
      }
      return { at: { x, y, z }, gap };
    }
    const measured: IAutoMovieGarmentStretchFit.IRegion[] = regions.map(
      measure,
    );
    return {
      regions: measured,
      success: measured.every(
        (region: IAutoMovieGarmentStretchFit.IRegion): boolean => region.success,
      ),
    };
  };
}

type Project = ReturnType<typeof garmentProjection>;

/** Zero-based region and skin triangle, hollow depth in metres and the limit on the nearest panel. */
type Describe = (
  region: number,
  triangle: number,
  depth: number,
  detail: string,
) => void;

interface IPanelCut {
  readonly layer: number;
  readonly panel: number;
  readonly limit: number;
}

interface IPossible extends IPanelCut {
  readonly planes: NonNullable<ReturnType<Project>>["planes"];
}

interface IBoundary extends IPanelCut {
  readonly triangle: number;
  readonly depth: number;
  readonly amount: number;
}

interface IUncovered {
  readonly face: number[];
  readonly amount: number;
  readonly triangle: number;
  readonly depth: number;
  readonly required: readonly IPatch[];
  readonly patches: readonly GarmentCoverageMask[];
}

interface IRegion {
  readonly region: IAutoMovieGarmentCoverage.IRegion;
  readonly eligible: readonly number[];
  readonly entries: NeutralEntry[];
}

interface IPatch {
  readonly mask: GarmentCoverageMask;
  readonly fraction: number;
}

type NeutralEntry =
  | {
      readonly type: "patches";
      readonly offset: number;
      readonly patches: readonly IPatch[];
    }
  | {
      readonly type: "invalid";
      readonly reason: string;
    };

interface IBaseClothFace extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly ordinal: number;
}

interface IClothFace extends IBaseClothFace {
  readonly cloth: number[];
  grid?: ReturnType<typeof garmentProjectionGrid>;
}

/** Only a face reached in this refit needs exact coordinates. */
function gridOf(face: IClothFace): ReturnType<typeof garmentProjectionGrid> {
  face.grid ??= garmentProjectionGrid(face.cloth);
  return face.grid;
}

function buildBaseHierarchy(
  positions: ArrayLike<number>,
  triangles: readonly number[],
  first?: number[][],
): IAutoMovieMeshQueryHierarchy<IBaseClothFace> | undefined {
  if (triangles.length === 0) return undefined;
  const entries: IBaseClothFace[] = [];
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let j: number = 0; j < triangles.length; j += 3) {
    const i0: number = 3 * triangles[j]!;
    const i1: number = 3 * triangles[j + 1]!;
    const i2: number = 3 * triangles[j + 2]!;
    if (
      i0 + 2 >= positions.length ||
      i1 + 2 >= positions.length ||
      i2 + 2 >= positions.length
    )
      return undefined;
    const cloth: number[] = triangle(positions, triangles, j);
    // The fallback draw can have overflowed during conversion to Float32.
    for (let k: number = 0; k < 9; ++k)
      if (Math.abs(cloth[k]!) === Infinity) return undefined;
    const { low, high } = box(cloth);
    first?.push(cloth);
    if (low[0]! < minX) minX = low[0]!;
    if (low[1]! < minY) minY = low[1]!;
    if (low[2]! < minZ) minZ = low[2]!;
    if (high[0]! > maxX) maxX = high[0]!;
    if (high[1]! > maxY) maxY = high[1]!;
    if (high[2]! > maxZ) maxZ = high[2]!;
    entries.push({
      ordinal: j,
      low,
      high,
      centre: low.map((lo, k) => lo / 2 + high[k]! / 2),
    });
  }
  if (!first && maxX <= minX && maxY <= minY && maxZ <= minZ)
    return undefined;
  return AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
    entries,
  );
}

type Box = Pick<IClothFace, "low" | "high">;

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

/**
 * A face box can reach well beyond the panel. Count support only
 * where the drawn triangle itself lies within the closed standoff,
 * so splitting a planar face cannot manufacture or remove a bridge.
 */
function touches(
  root: IAutoMovieMeshQueryHierarchy<IClothFace>, skin: Box, maximum: number,
  pending: IAutoMovieMeshQueryHierarchy<IClothFace>[],
  weights: Float64Array,
): boolean {
  const at = skin.low;
  pending.push(root);
  while (pending.length) {
    const node = pending.pop()!;
    if (!near(node, skin, maximum)) continue;
    if (node.type === "branch") pending.push(node.right, node.left);
    else
      for (const face of node.triangles) {
        if (!near(face, skin, maximum)) continue;
        const { cloth } = face;
        const squared = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
          at[0]!, at[1]!, at[2]!,
          cloth[0]!, cloth[1]!, cloth[2]!,
          cloth[3]!, cloth[4]!, cloth[5]!,
          cloth[6]!, cloth[7]!, cloth[8]!,
          weights,
        );
        if (squared <= maximum * maximum) {
          pending.length = 0;
          return true;
        }
      }
  }
  return false;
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

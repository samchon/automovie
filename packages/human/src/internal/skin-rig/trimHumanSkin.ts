import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";

type Source = IAutoMovieConstructionRealization.IMesh | IRegisteredHumanConstruction.IPacked["mesh"];
type Correspondence = Pick<IRegisteredHumanConstruction.IPacked["mesh"],
  "boundaries" | "openBoundaries" | "partners" | "net">;
type Geometry = Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> & Correspondence;
interface ITrimmed extends IAutoMovieConstructionRealization.IMesh, Correspondence {
  /** Owner, station from 0 to 1 along the owner's span, and phase. */
  readonly normalizedCoordinates: Float64Array;
  /** Minimum and maximum retained station per owner, both zero without a vertex. */
  readonly stationSpans: Float64Array;
  normalize(owner: number, station: number): number;
}

/** Materialize the same physical surface without copying or normalizing unused charts. */
export function trimHumanSkin(source: Source, demand: "geometry"): Geometry;
/**
 * Copy the skin's surface without the construction points that no triangle
 * uses, and measure each owner's span of stations on what is left.
 *
 * A trimmed point has no place on the skin and cannot end a material chart. The
 * stations themselves are kept for the binding beside the normalized ones.
 *
 * @param source Realized surface before the skin's preparation.
 * @param onRemap Receives the new row of each old one, -1 where it was dropped,
 *   or null when every row stayed. The map is final and safe to retain.
 */
export function trimHumanSkin(
  source: Source,
  onRemap?: (rawToRetained: Int32Array | null) => void,
): ITrimmed;
export function trimHumanSkin(
  source: Source,
  onRemap?: "geometry" | ((rawToRetained: Int32Array | null) => void),
): ITrimmed | Geometry {
  const count: number = source.positions.length / 3;
  const indices = new Array<number>(source.indices.length);
  let compact: AutoMovieGeometryMeshInspectionOperations.ICompactMeshVertices | undefined;
  if (onRemap === "geometry" && source.indices instanceof Uint32Array) {
    // The complete anatomical mesh usually uses every row. Prove this
    // while copying the corners, without building two identity maps.
    const used = new Uint8Array(count);
    for (let i = 0; i < indices.length; ++i) {
      const v = source.indices[i]!;
      if (v >= count) throw new Error(`A triangle uses a missing vertex ${v}.`);
      indices[i] = v;
      used[v] = 1;
    }
    if (used.includes(0)) {
      compact = AutoMovieGeometryMeshInspectionOperations.compactMeshVertices(count, indices);
      const { rows } = compact;
      for (let i = 0; i < indices.length; ++i) indices[i] = rows[indices[i]!]!;
    }
  } else {
    compact = AutoMovieGeometryMeshInspectionOperations.compactMeshVertices(count, source.indices);
    const { vertices, rows } = compact;
    // An unused suffix leaves all earlier row numbers unchanged.
    if (source.indices instanceof Uint32Array && vertices[vertices.length - 1] === vertices.length - 1) {
      for (let i = 0; i < indices.length; ++i) indices[i] = source.indices[i]!;
    } else {
      for (let i = 0; i < indices.length; ++i) indices[i] = rows[source.indices[i]!]!;
    }
  }
  const sourcePartners = "partners" in source ? source.partners : undefined;
  if (sourcePartners && sourcePartners.length !== count)
    throw new RangeError("The sagittal partner table does not cover the source mesh.");
  const retainedCount = compact?.vertices.length ?? count;
  const positions = new Array<number>(3 * retainedCount);
  const coordinates = onRemap === "geometry" ? undefined : new Array<number>(positions.length);
  const materials = source.owners;
  const spans = coordinates && materials.map(() => ({
    from: Infinity,
    to: -Infinity,
  }));
  // Take position and chart together in retained order. Only retained
  // stations contribute to the span, even on a folded or split seam.
  for (let v = 0; v < retainedCount; ++v) {
    const raw = compact ? compact.vertices[v]! : v;
    if (sourcePartners) {
      const mate = sourcePartners[raw]!;
      if (mate !== -1 && sourcePartners[mate] !== raw)
        throw new RangeError(`The sagittal partner of physical row ${raw} is not reciprocal.`);
    }
    const from = 3 * raw;
    const i = 3 * v;
    const owner = source.coordinates[from]!;
    if (!Number.isInteger(owner) || owner < 0 || owner >= materials.length || !(owner in materials))
      throw new Error("Invalid material coordinate on a retained skin vertex");
    positions[i] = source.positions[from]!;
    positions[i + 1] = source.positions[from + 1]!;
    positions[i + 2] = source.positions[from + 2]!;
    if (!coordinates || !spans) continue;
    const span = spans[owner]!;
    const station = source.coordinates[from + 1]!;
    span.from = Math.min(span.from, station);
    span.to = Math.max(span.to, station);
    coordinates[i] = owner;
    coordinates[i + 1] = station;
    coordinates[i + 2] = source.coordinates[from + 2]!;
  }
  const paths = "boundaries" in source ? source.boundaries : undefined;
  const openBoundaries = "openBoundaries" in source ? source.openBoundaries : undefined;
  if (openBoundaries)
    for (const name of openBoundaries)
      if (!paths || !Object.hasOwn(paths, name))
        throw new RangeError(`Open boundary ${name} has no physical rows.`);
  // Fissures have distinct, sometimes coincident, opposing rows. A nearest
  // point lookup would silently splice the two sides during compaction.
  const remap = retainedCount === count ? undefined : compact?.rows;
  function transfer(name: string, path: Int32Array): Int32Array {
    const result: Int32Array = remap ? new Int32Array(path.length) : path;
    for (let i = 0; i < path.length; ++i) {
      const row: number = path[i]!;
      const retained = remap ? remap[row] : row;
      if (retained === undefined || retained < 0 || retained >= retainedCount)
        throw new RangeError(`Boundary ${name} lost physical row ${row} during trim.`);
      if (remap) result[i] = retained;
    }
    return result;
  }
  const boundaries = paths && remap ? Object.fromEntries(
    Object.entries(paths).map(([name, path]) => [name, transfer(name, path)]),
  ) : paths;
  if (paths && !remap) for (const [name, path] of Object.entries(paths)) transfer(name, path);
  let net: IHumanSurfaceNet | undefined = "net" in source ? source.net : undefined;
  if (net) {
    // Both endpoints and every interior row define the interval. A
    // shorter path would assign different fractions to surviving rows.
    const rims: Record<string, readonly [Int32Array, Int32Array]> = {};
    for (const [name, [upper, lower]] of Object.entries(net.rims)) {
      const a = transfer(name, upper), b = transfer(name, lower);
      if (remap) rims[name] = [a, b];
    }
    const splits: Int32Array[] = [];
    for (const path of net.splits) {
      const ids = transfer("split", path);
      if (remap) splits.push(ids);
    }
    const cuts = net.cuts?.map((cut) => {
      const edges = transfer("cut " + cut.owner, cut.edges);
      return remap ? { ...cut, edges } : cut;
    });
    if (remap) net = { rims, splits, ...(cuts && { cuts }) };
  }
  let partners: Int32Array | undefined;
  if (sourcePartners) {
    if (!remap || !compact) partners = sourcePartners;
    else {
      partners = new Int32Array(retainedCount).fill(-1);
      for (let v = 0; v < retainedCount; ++v) {
        const other: number = sourcePartners[compact.vertices[v]!]!;
        if (other >= 0) partners[v] = remap[other] ?? -1;
      }
    }
  }
  const geometry = {
    positions, indices, ...(boundaries && { boundaries }), ...(openBoundaries && { openBoundaries }),
    ...(net && { net }), ...(partners && { partners }),
  };
  if (!coordinates || !spans || onRemap === "geometry" || !compact) return geometry;
  const { vertices, rows } = compact;
  const retainedSpans = spans;
  function normalize(owner: number, station: number): number {
    const { from, to }: { from: number; to: number } = retainedSpans[owner]!;
    return to - from > 1e-9 ? (station - from) / (to - from) : 0;
  }
  const normalizedCoordinates = new Float64Array(coordinates);
  for (let i = 0; i < coordinates.length; i += 3)
    normalizedCoordinates[i + 1] = normalize(coordinates[i]!, coordinates[i + 1]!);
  onRemap?.(vertices.length === count ? null : rows);
  return {
    ...geometry,
    coordinates,
    owners: source.owners,
    normalizedCoordinates,
    stationSpans: Float64Array.from(
      spans.flatMap(({ from, to }) => (from > to ? [0, 0] : [from, to])),
    ),
    normalize,
  };
}

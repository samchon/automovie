import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";

type Source = IAutoMovieConstructionRealization.IMesh | IRegisteredHumanConstruction.IPacked["mesh"];
type Geometry = Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
  Pick<IRegisteredHumanConstruction.IPacked["mesh"], "boundaries" | "openBoundaries">;
interface ITrimmed extends IAutoMovieConstructionRealization.IMesh {
  /** Owner, station from 0 to 1 along the owner's span, and phase. */
  readonly normalizedCoordinates: Float64Array;
  /** Minimum and maximum retained station per owner, both zero without a vertex. */
  readonly stationSpans: Float64Array;
  readonly partners?: Int32Array;
  readonly boundaries?: Readonly<Record<string, Int32Array>>;
  readonly openBoundaries?: ReadonlySet<string>;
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
    const from = 3 * (compact ? compact.vertices[v]! : v);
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
  if (paths && retainedCount === count)
    for (const [name, path] of Object.entries(paths))
      for (const row of path)
        if (row < 0 || row >= count)
          throw new RangeError(`Boundary ${name} lost physical row ${row} during trim.`);
  const remap = compact?.rows;
  const boundaries = !paths || !remap || retainedCount === count ? paths : Object.fromEntries(
    Object.entries(paths).map(([name, path]) => [name, path.map((row) => {
      const retained = remap[row];
      if (retained === undefined || retained < 0)
        throw new RangeError(`Boundary ${name} lost physical row ${row} during trim.`);
      return retained;
    })]),
  );
  const geometry = { positions, indices, ...(boundaries && { boundaries }), ...(openBoundaries && { openBoundaries }) };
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
  const sourcePartners: Int32Array | undefined = (
    source as { readonly partners?: Int32Array }
  ).partners;
  let partners: Int32Array | undefined;
  if (sourcePartners !== undefined && sourcePartners.length === count) {
    if (vertices.length === count) partners = sourcePartners;
    else {
      partners = new Int32Array(vertices.length).fill(-1);
      for (let v = 0; v < vertices.length; ++v) {
        const oldPartner: number = sourcePartners[vertices[v]!]!;
        if (oldPartner >= 0) {
          const mapped: number = rows[oldPartner]!;
          if (mapped >= 0) partners[v] = mapped;
        }
      }
    }
  }
  onRemap?.(vertices.length === count ? null : rows);
  return {
    ...geometry,
    coordinates,
    owners: source.owners,
    normalizedCoordinates,
    stationSpans: Float64Array.from(
      spans.flatMap(({ from, to }) => (from > to ? [0, 0] : [from, to])),
    ),
    ...(partners !== undefined && { partners }),
    normalize,
  };
}

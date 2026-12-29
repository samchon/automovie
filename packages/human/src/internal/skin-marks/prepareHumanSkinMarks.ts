import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanSkinPoint } from "@automovie/interface";

import type { IHumanSkinMarkDraws } from "./IHumanSkinMarkDraws";
import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinMarkSupport } from "./IHumanSkinMarkSupport";
import type { IHumanSkinMarkSurface } from "./IHumanSkinMarkSurface";
import type { IHumanSkinMarkTable } from "./IHumanSkinMarkTable";
import type { IHumanSkinMarks } from "./IHumanSkinMarks";
import type { IHumanSkinMarksInput } from "./IHumanSkinMarksInput";
import { addressHumanSkinTriangles } from "./addressHumanSkinTriangles";
import { coverHumanSkinMark } from "./coverHumanSkinMark";
import { drawHumanSkinMarks } from "./drawHumanSkinMarks";
import { indexHumanSkinMarkSupport } from "./indexHumanSkinMarkSupport";
import { rippleHumanSkinMark } from "./rippleHumanSkinMark";

/**
 * Seed any number of mark fields on one rest skin and prepare their filtered
 * coverage.
 *
 * Positions are metres, areas rest square centimetres of the flat triangles
 * and diameters rest millimetres. Region weights interpolate linearly over a
 * triangle, so a field's expected marks there are its density times the
 * weight's integral, `area * (w0 + w1 + w2) / 3`. `drawHumanSkinMarks` places them.
 *
 * Triangles are visited in address order and every sum runs in that order, so
 * marks are independent of vertex numbering, triangle order, corner rotation and
 * any partition of the work, and one field never perturbs another. A new seed
 * redraws every mark; a new contrast redraws none.
 *
 * Each mark is a disc on the rest surface measured by straight rest distance,
 * which departs from the geodesic by under one percent for a 6 mm mark on a 7 mm
 * radius fingertip. A field may shift the disc's outline by a noise of the
 * mark's own and blur it over a share of its radius. The blur joins the filter as
 * the root of their squared radii, so a blurred mark keeps its area-weighted
 * pigment as a filtered one does.
 *
 * Marks of one field that overlap merge: the part they leave bare is the product
 * of the parts each leaves, and the contrast acts once on what they cover
 * together. Full marks therefore make one even patch at every contrast.
 *
 * @param input The rest skin and its fields.
 * @returns The marks and their coverage sampler.
 * @throws RangeError For an input outside its documented range.
 * @throws Error From physical vertex resolution, for malformed or separated
 *   seam correspondence.
 */
export function prepareHumanSkinMarks(
  input: IHumanSkinMarksInput,
): IHumanSkinMarks {
  const filter: number | ArrayLike<number> = input.filterRadiusMm;
  if (typeof filter !== "number" && filter.length !== input.indices.length / 3)
    throw new RangeError(
      "prepareHumanSkinMarks: filter radii need one value per triangle",
    );
  let widest: number = 0;
  if (typeof filter === "number") {
    if (filter < 0)
      throw new RangeError(
        "prepareHumanSkinMarks: filter radius must be non-negative",
      );
    widest = filter;
  } else {
    for (let i: number = 0; i < filter.length; ++i) {
      const radius: number = filter[i]!;
      if (radius < 0)
        throw new RangeError(
          "prepareHumanSkinMarks: filter radius must be non-negative",
        );
      if (radius > widest) widest = radius;
    }
  }
  const { positions, indices, coordinates, fields }: IHumanSkinMarksInput = input;
  if (
    positions.length % 3 !== 0 ||
    indices.length % 3 !== 0 ||
    coordinates.length !== positions.length
  )
    throw new RangeError("prepareHumanSkinMarks: misaligned mesh arrays");
  const vertexCount: number = positions.length / 3;
  const triangleCount: number = indices.length / 3;
  if (fields.length === 0) return emptyMarks(filter, triangleCount, fields);

  const rest: Float64Array = Float64Array.from(positions);
  // A translation does not change a mark. Guard overflow in the squared
  // distance across the mesh, using its extent rather than its offset.
  let diagonal: number = 0;
  for (let axis: number = 0; axis < 3 && vertexCount > 0; ++axis) {
    let low: number = rest[axis]!;
    let high: number = low;
    for (let i: number = axis + 3; i < rest.length; i += 3) {
      low = Math.min(low, rest[i]!);
      high = Math.max(high, rest[i]!);
    }
    const span: number = high - low;
    diagonal += span * span;
  }
  if (diagonal === Infinity)
    throw new RangeError("prepareHumanSkinMarks: mesh extent overflows the squared distance");
  const corners: Int32Array = new Int32Array(indices.length);
  for (let i: number = 0; i < indices.length; ++i) {
    const v: number = indices[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount)
      throw new RangeError(
        `prepareHumanSkinMarks: index ${i} names no vertex`,
      );
    corners[i] = v;
  }
  const weights: readonly Float64Array[] = fields.map((
    field: IHumanSkinMarkField,
  ): Float64Array => admitWeights(field.weights, vertexCount, field.name));
  const surface: IHumanSkinMarkSurface = orderTriangles(
    input,
    rest,
    corners,
    weights.filter((_, i: number): boolean => fields[i]!.population.type !== "placed"),
  );

  const draws: readonly IHumanSkinMarkDraws[] = fields.map((
    field: IHumanSkinMarkField, f: number,
  ): IHumanSkinMarkDraws => drawHumanSkinMarks(surface, field, weights[f]!));
  let markCount: number = 0;
  for (const drawn of draws) markCount += drawn.radius.length;
  if (markCount === 0) return emptyMarks(filter, triangleCount, fields);

  // The fields' marks follow one another, and each field's table views its part.
  const owner = fields.length <= 256
    ? new Uint8Array(markCount)
    : fields.length <= 65536
      ? new Uint16Array(markCount)
      : new Uint32Array(markCount);
  // Sample with the radii that defined support, even if the caller reuses its input.
  const radiiOfFaces = typeof filter === "number"
    ? filter
    : Float64Array.from(filter);
  const centres: Float64Array = new Float64Array(3 * markCount);
  const radii: Float64Array = new Float64Array(markCount);
  const shares: Float32Array = new Float32Array(markCount);
  const holding: Int32Array = new Int32Array(markCount);
  const reach: Float64Array = new Float64Array(markCount);
  const outlined: boolean = draws.some(
    (drawn: IHumanSkinMarkDraws): boolean => drawn.outline.length > 0,
  );
  const outlines: Float32Array = new Float32Array(outlined ? 3 * markCount : 0);
  const invMmPerM: number = 1 / MM_PER_M;
  const tables: IHumanSkinMarkTable[] = [];
  let columnBytes: number = 0;
  for (let f: number = 0, first: number = 0; f < fields.length; ++f) {
    const { contrast, irregularity, softness }: IHumanSkinMarkField = fields[f]!;
    const drawn: IHumanSkinMarkDraws = draws[f]!;
    const count: number = drawn.radius.length;
    centres.set(drawn.centre, 3 * first);
    radii.set(drawn.radius, first);
    shares.set(drawn.share, first);
    holding.set(drawn.triangle, first);
    if (outlined) outlines.set(drawn.outline, 3 * first);
    owner.fill(f, first, first + count);
    for (let m: number = first; m < first + count; ++m) {
      const r: number = radii[m]!;
      const extent: number = (r * (1 +
        irregularity) +
        blur(widest, softness, r)) *
        invMmPerM;
      // Detect overflow of the squared support used in the distance test.
      if (extent * extent === Infinity)
        throw new RangeError("prepareHumanSkinMarks: filter radius overflows the squared support");
      reach[m] = extent;
    }
    const address: Uint32Array = Uint32Array.from(drawn.address);
    const ordinal: Uint32Array = Uint32Array.from(drawn.ordinal);
    const bound: Float64Array = Float64Array.from(drawn.weights);
    columnBytes += address.byteLength + ordinal.byteLength + bound.byteLength;
    tables.push(
      table(
        {
          count,
          contrast,
          address,
          ordinal,
          triangle: holding.subarray(first, first + count),
          weights: bound,
          centre: centres.subarray(3 * first, 3 * (first + count)),
          radiusMm: radii.subarray(first, first + count),
          share: shares.subarray(first, first + count),
        },
        corners,
      ),
    );
    first += count;
  }
  const physical: readonly number[] = AutoMovieGeometryMath.resolveMeshPhysicalVertices({
    positions,
    ...(input.physicalVertices === undefined
      ? {}
      : { physicalVertices: input.physicalVertices }),
  }).vertices;
  const support: IHumanSkinMarkSupport = indexHumanSkinMarkSupport(
    rest,
    corners,
    physical,
    centres,
    holding,
    reach,
    (mark: number): Uint8Array | undefined => fields[owner[mark]!]!.closed,
  );

  const { offsets, marks }: IHumanSkinMarkSupport = support;
  let raised: Uint8Array | null = null;
  for (let t: number = 0; t < triangleCount; ++t)
    for (let e: number = offsets[t]!; e < offsets[t + 1]!; ++e)
      if (fields[owner[marks[e]!]!]!.relief !== 0) {
        raised ??= new Uint8Array(triangleCount);
        raised[t] = 1;
        break;
      }
  const contrasts: readonly number[] = fields.map(
    (field: IHumanSkinMarkField): number => field.contrast,
  );
  const softnesses: readonly number[] = fields.map(
    (field: IHumanSkinMarkField): number => field.softness,
  );
  const irregularities: readonly number[] = fields.map(
    (field: IHumanSkinMarkField): number => field.irregularity,
  );
  return {
    tables,
    filterRadiusMm: radiiOfFaces,
    retainedBytes:
      columnBytes +
      (typeof radiiOfFaces === "number" ? 0 : radiiOfFaces.byteLength) +
      rest.byteLength +
      corners.byteLength +
      offsets.byteLength +
      marks.byteLength +
      owner.byteLength +
      centres.byteLength +
      radii.byteLength +
      shares.byteLength +
      holding.byteLength +
      outlines.byteLength +
      (raised?.byteLength ?? 0),
    raised,
    sample(
      triangle: number,
      w0: number,
      w1: number,
      w2: number,
      out: number[] | Float64Array,
    ): void {
      if (
        !Number.isInteger(triangle) || triangle < 0 || triangle >= triangleCount
      )
        throw new RangeError(
          `IHumanSkinMarks.sample: triangle ${triangle} outside the mesh`,
        );
      // The bare share each field leaves.
      for (let f: number = 0; f < contrasts.length; ++f) out[f] = 1;
      const begin: number = offsets[triangle]!;
      const end: number = offsets[triangle + 1]!;
      if (begin < end) {
        const texel: number = typeof radiiOfFaces === "number" ? radiiOfFaces : radiiOfFaces[triangle]!;
        const tri: number = 3 * triangle;
        const a: number = 3 * corners[tri]!;
        const b: number = 3 * corners[tri + 1]!;
        const c: number = 3 * corners[tri + 2]!;
        const px: number = w0 * rest[a]! + w1 * rest[b]! + w2 * rest[c]!;
        const py: number =
          w0 * rest[a + 1]! + w1 * rest[b + 1]! + w2 * rest[c + 1]!;
        const pz: number =
          w0 * rest[a + 2]! + w1 * rest[b + 2]! + w2 * rest[c + 2]!;
        for (let e: number = begin; e < end; ++e) {
          const m: number = marks[e]!;
          const m3: number = 3 * m;
          const dx: number = px - centres[m3]!;
          const dy: number = py - centres[m3 + 1]!;
          const dz: number = pz - centres[m3 + 2]!;
          const f: number = owner[m]!;
          const rMm: number = radii[m]!;
          const kernel: number = blur(texel, softnesses[f]!, rMm);
          const uneven: number = irregularities[f]!;
          const limitM: number = (rMm * (1 + uneven) + kernel) * invMmPerM;
          const d2: number = dx * dx + dy * dy + dz * dz;
          if (d2 >= limitM * limitM) continue;
          let distance: number = Math.sqrt(d2) * MM_PER_M;
          // Inside the reach of the outline alone the noise decides nothing.
          if (uneven > 0 && distance > rMm * (1 - uneven) - kernel) {
            const scale: number = MM_PER_M / rMm;
            distance -= uneven * rMm * rippleHumanSkinMark(
              dx * scale + outlines[m3]!, dy * scale + outlines[m3 + 1]!, dz * scale + outlines[m3 + 2]!,
            );
            if (distance < 0) distance = 0;
          }
          out[f] = out[f]! * (1 - shares[m]! * coverHumanSkinMark(rMm, kernel, distance));
        }
      }
      for (let f: number = 0; f < contrasts.length; ++f)
        out[f] = contrasts[f]! * (1 - out[f]!);
    },
    hasMarks(triangle: number): boolean {
      return offsets[triangle]! < offsets[triangle + 1]!;
    },
  };
}

/** Radius of the disc that filters and blurs one mark, millimetres. */
function blur(texel: number, softness: number, radius: number): number {
  return softness === 0
    ? texel
    : AutoMovieGeometryMath.hypot(texel, softness * radius);
}

const EMPTY_ORDER: Int32Array = new Int32Array(0);
const EMPTY_SLOTS: Uint8Array = new Uint8Array(0);
const EMPTY_KEY: Uint32Array = new Uint32Array(0);

/** Address every triangle that some field may populate and sort them by it. */
function orderTriangles(
  input: IHumanSkinMarksInput,
  rest: Float64Array,
  corners: Int32Array,
  weights: readonly Float64Array[],
): IHumanSkinMarkSurface {
  if (weights.length === 0)
    return {
      rest, corners, order: EMPTY_ORDER, triangles: EMPTY_ORDER,
      slots: EMPTY_SLOTS, key: EMPTY_KEY,
    };
  const listed: number[] = [];
  for (let t: number = 0; t < corners.length / 3; ++t) {
    const a: number = corners[3 * t]!;
    const b: number = corners[3 * t + 1]!;
    const c: number = corners[3 * t + 2]!;
    if (
      weights.some((values: Float64Array): boolean => values[a]! + values[b]! + values[c]! > 0)
    )
      listed.push(t);
  }
  const triangles: Int32Array = Int32Array.from(listed);
  const key: Uint32Array = new Uint32Array(2 * triangles.length);
  const slots: Uint8Array = new Uint8Array(3 * triangles.length);
  addressHumanSkinTriangles(
    input.coordinates,
    input.owners,
    rest,
    corners,
    triangles,
    key,
    slots,
  );
  const order: Int32Array = Int32Array.from(
    { length: triangles.length },
    (_: unknown, i: number): number => i,
  ).sort((i: number, j: number): number => {
    const hi: number = key[2 * i + 1]! - key[2 * j + 1]!;
    if (hi !== 0) return hi;
    const lo: number = key[2 * i]! - key[2 * j]!;
    if (lo !== 0) return lo;
    // Equal keys mean equal corner coordinates; compare where they lie.
    for (let s: number = 0; s < 3; ++s) {
      const p: number = 3 * corners[3 * triangles[i]! + slots[3 * i + s]!]!;
      const q: number = 3 * corners[3 * triangles[j]! + slots[3 * j + s]!]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        const d: number = rest[p + axis]! - rest[q + axis]!;
        if (d !== 0) return d;
      }
    }
    return triangles[i]! - triangles[j]!;
  });
  return { rest, corners, triangles, key, slots, order };
}

/** A field's table with its centres bound to the mesh corners. */
function table(
  columns: Omit<IHumanSkinMarkTable, "point">,
  corners: Int32Array,
): IHumanSkinMarkTable {
  const { count, triangle, weights }: typeof columns = columns;
  return {
    ...columns,
    point(mark: number): IAutoMovieHumanSkinPoint {
      if (!Number.isInteger(mark) || mark < 0 || mark >= count)
        throw new RangeError(`IHumanSkinMarkTable.point: no mark ${mark}`);
      const t: number = 3 * triangle[mark]!;
      return {
        vertices: [corners[t]!, corners[t + 1]!, corners[t + 2]!],
        weights: [
          weights[3 * mark]!,
          weights[3 * mark + 1]!,
          weights[3 * mark + 2]!,
        ],
      };
    },
  };
}

/** Marks with nothing drawn, retaining no array. */
function emptyMarks(
  filter: number | ArrayLike<number>,
  triangleCount: number,
  fields: readonly IHumanSkinMarkField[],
): IHumanSkinMarks {
  return {
    tables: fields.map((
      { contrast }: IHumanSkinMarkField,
    ): IHumanSkinMarkTable => table({
      count: 0,
      contrast,
      address: new Uint32Array(0),
      ordinal: new Uint32Array(0),
      triangle: new Int32Array(0),
      weights: new Float64Array(0),
      centre: new Float64Array(0),
      radiusMm: new Float64Array(0),
      share: new Float32Array(0),
    }, new Int32Array(0))),
    filterRadiusMm: filter,
    retainedBytes: 0,
    raised: null,
    hasMarks(): boolean {
      return false;
    },
    sample(
      triangle: number,
      _w0: number,
      _w1: number,
      _w2: number,
      out: number[] | Float64Array,
    ): void {
      if (
        !Number.isInteger(triangle) || triangle < 0 || triangle >= triangleCount
      )
        throw new RangeError(
          `IHumanSkinMarks.sample: triangle ${triangle} outside the mesh`,
        );
      out.fill(0);
    },
  };
}

/** A private copy of per-vertex region weights, each in `[0, 1]`. */
function admitWeights(
  values: ArrayLike<number>,
  vertexCount: number,
  field: string,
): Float64Array {
  if (values.length !== vertexCount)
    throw new RangeError(
      `prepareHumanSkinMarks: ${field} weights need one value per vertex`,
    );
  const copy: Float64Array = new Float64Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const value: number = values[v]!;
    if (value < 0 || value > 1)
      throw new RangeError(
        `prepareHumanSkinMarks: ${field} weight of vertex ${v} outside [0, 1]`,
      );
    copy[v] = value;
  }
  return copy;
}

/** Millimetres per metre. */
const MM_PER_M: number = 1000;

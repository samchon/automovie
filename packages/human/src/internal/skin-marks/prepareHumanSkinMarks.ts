import { AutoMovieGeometryMath, AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  IAutoMovieHumanAcne,
  IAutoMovieHumanFreckles,
  IAutoMovieHumanMoles,
  IAutoMovieHumanSkinPoint,
} from "@automovie/interface";

import type { IHumanSkinMarkSupport } from "./IHumanSkinMarkSupport";
import type { IHumanSkinMarkTable } from "./IHumanSkinMarkTable";
import type { IHumanSkinMarks } from "./IHumanSkinMarks";
import type { IHumanSkinMarksInput } from "./IHumanSkinMarksInput";
import { addressHumanSkinTriangles } from "./addressHumanSkinTriangles";
import { coverHumanSkinMark } from "./coverHumanSkinMark";
import { indexHumanSkinMarkSupport } from "./indexHumanSkinMarkSupport";

/**
 * Seed freckles, moles and inflamed spots on one rest skin and prepare their
 * filtered coverage.
 *
 * Positions are metres, areas rest square centimetres of the flat triangles
 * and diameters rest millimetres. Region weights interpolate linearly over a
 * triangle, so a field's expected marks there are its density times the
 * weight's integral, `area * (w0 + w1 + w2) / 3`.
 *
 * Each triangle draws an independent Poisson count of freckles, and another of
 * inflamed spots, with that
 * expectation, so the body's count is Poisson with the integrated mean and a
 * fractional expectation survives. Moles take `floor(count)` draws plus one
 * more with probability `count - floor(count)`, the least-variance integer
 * count of that expectation (1.5 gives one or two, equally likely), and each
 * lands by weighted area over eligible skin alone.
 *
 * A centre follows the interpolated weight exactly. A corner is chosen in
 * proportion to its weight, then the point is drawn from that corner's linear
 * density, a Dirichlet(2, 1, 1) law: the corner's barycentric coordinate is
 * Beta(2, 2) by its closed-form quantile and the other two split the rest
 * uniformly. Skin whose weight is zero therefore holds no centre.
 *
 * Every draw reads Philox4x32-10 (Salmon et al. 2011, SC11), keyed by the seed
 * and the field, at a counter naming a triangle's material address for
 * freckles and inflamed spots or the whole-body ordinal for moles. Triangles are visited in
 * address order and every sum runs in that order, so marks are independent of
 * vertex numbering, triangle order, corner rotation and any partition of the
 * work, and one field never perturbs another. A new seed redraws every mark; a
 * new contrast redraws none.
 *
 * Diameters spread log-uniformly from a third of the authored largest to the
 * largest. Unverified: the freckle and mole contracts fix only that range, the
 * acne contract only its largest, and no size distribution was found. Each mark is a
 * disc on the rest surface measured by straight rest distance, which departs
 * from the geodesic by under one percent for a 6 mm mark on a 7 mm radius
 * fingertip. Its edge is sharp, since no width of a lesion border was found, and
 * a sample averages it over the filter disc alone.
 *
 * @param input The rest skin, its region weights and the authored fields.
 * @returns The marks and their coverage sampler.
 * @throws RangeError For an input outside its documented range.
 * @throws Error From physical vertex resolution, for malformed or separated
 *   seam correspondence.
 */
export function prepareHumanSkinMarks(
  input: IHumanSkinMarksInput,
): IHumanSkinMarks {
  const seed: number = input.appearance.seed ?? 0;
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError(
      "prepareHumanSkinMarks: seed outside the unsigned 32-bit range",
    );
  const filter: number | ArrayLike<number> = input.filterRadiusMm;
  if (typeof filter !== "number" && filter.length !== input.indices.length / 3)
    throw new RangeError(
      "prepareHumanSkinMarks: filter radii need one value per triangle",
    );
  let widest: number = 0;
  if (typeof filter === "number") {
    // Reject infinite filter radius before building mark spatial cells.
    if (filter < 0 || filter === Infinity)
      throw new RangeError(
        "prepareHumanSkinMarks: filter radius must be finite and non-negative",
      );
    widest = filter;
  } else {
    for (let i: number = 0; i < filter.length; ++i) {
      const radius: number = filter[i]!;
      // Reject infinite filter radius before building mark spatial cells.
      if (radius < 0 || radius === Infinity)
        throw new RangeError(
          "prepareHumanSkinMarks: filter radius must be finite and non-negative",
        );
      if (radius > widest) widest = radius;
    }
  }
  const freckles: IAutoMovieHumanFreckles | null = admitFreckles(
    input.appearance.freckles,
  );
  const moles: IAutoMovieHumanMoles | null = admitMoles(input.appearance.moles);
  const acne: IAutoMovieHumanAcne | null = admitAcne(input.appearance.acne);
  const { positions, indices, coordinates }: IHumanSkinMarksInput = input;
  if (
    positions.length % 3 !== 0 ||
    indices.length % 3 !== 0 ||
    coordinates.length !== positions.length
  )
    throw new RangeError("prepareHumanSkinMarks: misaligned mesh arrays");
  const vertexCount: number = positions.length / 3;
  const triangleCount: number = indices.length / 3;
  const contrasts: readonly [number, number, number] = [
    freckles?.contrast ?? 0,
    moles?.contrast ?? 0,
    acne?.severity ?? 0,
  ];
  if (freckles === null && moles === null && acne === null)
    return emptyMarks(filter, triangleCount, contrasts);

  const rest: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < positions.length; ++i) {
    const x: number = positions[i]!;
    if (Math.abs(x) < Infinity) rest[i] = x;
    else
      throw new RangeError(
        `prepareHumanSkinMarks: position component ${i} is not finite`,
      );
  }
  const corners: Int32Array = new Int32Array(indices.length);
  for (let i: number = 0; i < indices.length; ++i) {
    const v: number = indices[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount)
      throw new RangeError(
        `prepareHumanSkinMarks: index ${i} names no vertex`,
      );
    corners[i] = v;
  }
  const freckleWeights: Float64Array | null =
    freckles === null
      ? null
      : admitWeights(input.freckleWeights, vertexCount, "freckle");
  const moleWeights: Float64Array | null =
    moles === null
      ? null
      : admitWeights(input.moleWeights, vertexCount, "mole");
  const acneWeights: Float64Array | null =
    acne === null ? null : admitWeights(input.acneWeights, vertexCount, "acne");

  // Only triangles some requested field may populate need an address.
  const listed: number[] = [];
  for (let t: number = 0; t < triangleCount; ++t) {
    const a: number = corners[3 * t]!;
    const b: number = corners[3 * t + 1]!;
    const c: number = corners[3 * t + 2]!;
    if (
      (freckleWeights !== null &&
        freckleWeights[a]! + freckleWeights[b]! + freckleWeights[c]! > 0) ||
      (moleWeights !== null &&
        moleWeights[a]! + moleWeights[b]! + moleWeights[c]! > 0) ||
      (acneWeights !== null &&
        acneWeights[a]! + acneWeights[b]! + acneWeights[c]! > 0)
    )
      listed.push(t);
  }
  const triangles: Int32Array = Int32Array.from(listed);
  const key: Uint32Array = new Uint32Array(2 * triangles.length);
  const slots: Uint8Array = new Uint8Array(3 * triangles.length);
  addressHumanSkinTriangles(
    coordinates,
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

  /** Vertex of canonical corner `s` of listed triangle `i`. */
  function vertexOf(i: number, s: number): number {
    return corners[3 * triangles[i]! + slots[3 * i + s]!]!;
  }

  /** Rest area of listed triangle `i` in canonical corner order, cm^2. */
  function areaOf(i: number): number {
    const a: number = 3 * vertexOf(i, 0);
    const b: number = 3 * vertexOf(i, 1);
    const c: number = 3 * vertexOf(i, 2);
    const ux: number = rest[b]! - rest[a]!;
    const uy: number = rest[b + 1]! - rest[a + 1]!;
    const uz: number = rest[b + 2]! - rest[a + 2]!;
    const vx: number = rest[c]! - rest[a]!;
    const vy: number = rest[c + 1]! - rest[a + 1]!;
    const vz: number = rest[c + 2]! - rest[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    return 0.5 *
      Math.sqrt(nx * nx + ny * ny + nz * nz) *
      SQUARE_CM_PER_SQUARE_M;
  }

  const beta: [number, number, number] = [0, 0, 0];

  /** Append the mark at canonical barycentric `beta` of listed triangle `i`. */
  function append(
    columns: IMarkColumns,
    i: number,
    ordinal: number,
    radius: number,
  ): void {
    const a: number = 3 * vertexOf(i, 0);
    const b: number = 3 * vertexOf(i, 1);
    const c: number = 3 * vertexOf(i, 2);
    for (let axis: number = 0; axis < 3; ++axis)
      columns.centre.push(
        beta[0] * rest[a + axis]! +
          beta[1] * rest[b + axis]! +
          beta[2] * rest[c + axis]!,
      );
    const weights: [number, number, number] = [0, 0, 0];
    weights[slots[3 * i]!] = beta[0];
    weights[slots[3 * i + 1]!] = beta[1];
    weights[slots[3 * i + 2]!] = beta[2];
    columns.weights.push(weights[0], weights[1], weights[2]);
    columns.triangle.push(triangles[i]!);
    columns.address.push(key[2 * i]!, key[2 * i + 1]!);
    columns.ordinal.push(ordinal);
    columns.radius.push(radius);
  }

  /** One field's marks at a weighted density per square centimetre. */
  function scatter(
    field: Pick<IAutoMovieHumanFreckles, "density" | "diameterMm"> | null,
    weights: Float64Array | null,
    id: number,
  ): IMarkColumns {
    const columns: IMarkColumns = emptyColumns();
    if (field === null || weights === null) return columns;
    const stream: readonly [number, number] = [seed, id];
    for (let r: number = 0; r < order.length; ++r) {
      const i: number = order[r]!;
      const wa: number = weights[vertexOf(i, 0)]!;
      const wb: number = weights[vertexOf(i, 1)]!;
      const wc: number = weights[vertexOf(i, 2)]!;
      const sum: number = wa + wb + wc;
      if (sum === 0) continue;
      const mean: number = (field.density * areaOf(i) * sum) / 3;
      if (mean <= 0) continue;
      const lo: number = key[2 * i]!;
      const hi: number = key[2 * i + 1]!;
      const count: number = drawPoisson(mean, lo, hi, stream);
      for (let k: number = 0; k < count; ++k) {
        const block: [number, number, number, number] =
          AutoMovieGeometryRandom.philox4x32([lo, hi, k, PLACE_DRAW], stream);
        place(
          wa,
          wb,
          wc,
          uniform(block[0]),
          uniform(block[1]),
          uniform(block[2]),
          beta,
        );
        append(columns, i, k, radiusOf(field.diameterMm, uniform(block[3])));
      }
    }
    return columns;
  }

  const freckleColumns: IMarkColumns = scatter(
    freckles,
    freckleWeights,
    FRECKLE_STREAM,
  );
  const acneColumns: IMarkColumns = scatter(acne, acneWeights, ACNE_STREAM);
  const moleColumns: IMarkColumns = emptyColumns();
  if (moles !== null && moleWeights !== null) {
    const stream: readonly [number, number] = [seed, MOLE_STREAM];
    const cumulative: Float64Array = new Float64Array(order.length);
    let total: number = 0;
    for (let r: number = 0; r < order.length; ++r) {
      const i: number = order[r]!;
      const sum: number =
        moleWeights[vertexOf(i, 0)]! +
        moleWeights[vertexOf(i, 1)]! +
        moleWeights[vertexOf(i, 2)]!;
      if (sum > 0) total += (areaOf(i) * sum) / 3;
      cumulative[r] = total;
    }
    // Without eligible area no mole can honour the expectation; none is drawn.
    if (total > 0) {
      const whole: number = Math.floor(moles.count);
      const extra: number =
        uniform(AutoMovieGeometryRandom.philox4x32([0, 0, 0, COUNT_DRAW], stream)[0]) <
        moles.count - whole
          ? 1
          : 0;
      for (let j: number = 0; j < whole + extra; ++j) {
        const block: [number, number, number, number] =
          AutoMovieGeometryRandom.philox4x32([0, 0, j, PLACE_DRAW], stream);
        const target: number = uniform(block[0]) * total;
        let low: number = 0;
        let high: number = order.length - 1;
        while (low < high) {
          const mid: number = (low + high) >>> 1;
          if (cumulative[mid]! > target) high = mid;
          else low = mid + 1;
        }
        const i: number = order[low]!;
        place(
          moleWeights[vertexOf(i, 0)]!,
          moleWeights[vertexOf(i, 1)]!,
          moleWeights[vertexOf(i, 2)]!,
          uniform(block[1]),
          uniform(block[2]),
          uniform(block[3]),
          beta,
        );
        const size: number = uniform(
          AutoMovieGeometryRandom.philox4x32([0, 0, j, SIZE_DRAW], stream)[0],
        );
        append(moleColumns, i, j, radiusOf(moles.diameterMm, size));
      }
    }
  }

  const all: readonly IMarkColumns[] = [
    freckleColumns,
    moleColumns,
    acneColumns,
  ];
  const tables: readonly IHumanSkinMarkTable[] = all.map(
    (columns: IMarkColumns, f: number): IHumanSkinMarkTable =>
      table(columns, contrasts[f]!, corners),
  );
  // Field of each mark, the fields' marks following one another.
  const markCount: number = tables[0]!.count + tables[1]!.count + tables[2]!.count;
  if (markCount === 0) return emptyMarks(filter, triangleCount, contrasts);

  const field: Uint8Array = new Uint8Array(markCount);
  const centres: Float64Array = new Float64Array(3 * markCount);
  const radii: Float64Array = new Float64Array(markCount);
  const holding: Int32Array = new Int32Array(markCount);
  const reach: Float64Array = new Float64Array(markCount);
  const invMmPerM: number = 1 / MM_PER_M;
  for (let f: number = 0, cursor: number = 0; f < 3; ++f) {
    const cols: IMarkColumns = all[f]!;
    const n: number = cols.radius.length;
    const colCentres: number[] = cols.centre;
    const colRadii: number[] = cols.radius;
    const colTriangles: number[] = cols.triangle;
    for (let i: number = 0; i < n; ++i, ++cursor) {
      field[cursor] = f;
      const r: number = colRadii[i]!;
      radii[cursor] = r;
      reach[cursor] = (r + widest) * invMmPerM;
      holding[cursor] = colTriangles[i]!;
      const dst: number = 3 * cursor;
      const src: number = 3 * i;
      centres[dst] = colCentres[src]!;
      centres[dst + 1] = colCentres[src + 1]!;
      centres[dst + 2] = colCentres[src + 2]!;
    }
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
  );

  const { offsets, marks }: IHumanSkinMarkSupport = support;
  const retainedBytes: number =
    rest.byteLength +
    corners.byteLength +
    offsets.byteLength +
    marks.byteLength +
    field.byteLength +
    centres.byteLength +
    radii.byteLength +
    tables.reduce((sum: number, entry: IHumanSkinMarkTable): number => sum + tableBytes(entry), 0);
  return {
    freckles: tables[0]!,
    moles: tables[1]!,
    acne: tables[2]!,
    filterRadiusMm: filter,
    retainedBytes,
    sample(
      triangle: number,
      w0: number,
      w1: number,
      w2: number,
      out: [number, number, number],
    ): void {
      if (!Number.isInteger(triangle) || triangle < 0 || triangle >= triangleCount)
        throw new RangeError(
          `IHumanSkinMarks.sample: triangle ${triangle} outside the mesh`,
        );
      // The bare share each field leaves.
      out[0] = 1;
      out[1] = 1;
      out[2] = 1;
      const begin: number = offsets[triangle]!;
      const end: number = offsets[triangle + 1]!;
      if (begin < end) {
        const kernel: number = typeof filter === "number" ? filter : filter[triangle]!;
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
          const rMm: number = radii[m]!;
          const limitM: number = (rMm + kernel) * invMmPerM;
          const d2: number = dx * dx + dy * dy + dz * dz;
          if (d2 >= limitM * limitM) continue;
          const distance: number = Math.sqrt(d2) * MM_PER_M;
          const f: number = field[m]!;
          out[f] = out[f]! * (1 - contrasts[f]! * coverHumanSkinMark(rMm, kernel, distance));
        }
      }
      out[0] = 1 - out[0];
      out[1] = 1 - out[1];
      out[2] = 1 - out[2];
    },
    hasMarks(triangle: number): boolean {
      return offsets[triangle]! < offsets[triangle + 1]!;
    },
  };
}
/** Growing columns of one field's marks before they are frozen. */
interface IMarkColumns {
  address: number[];
  ordinal: number[];
  triangle: number[];
  weights: number[];
  centre: number[];
  radius: number[];
}

/** Empty mark columns. */
function emptyColumns(): IMarkColumns {
  return {
    address: [],
    ordinal: [],
    triangle: [],
    weights: [],
    centre: [],
    radius: [],
  };
}

/** Freeze one field's columns into a table bound to the mesh corners. */
function table(
  columns: IMarkColumns,
  contrast: number,
  corners: Int32Array,
): IHumanSkinMarkTable {
  const count: number = columns.ordinal.length;
  const triangle: Int32Array = Int32Array.from(columns.triangle);
  const weights: Float64Array = Float64Array.from(columns.weights);
  return {
    count,
    contrast,
    address: Uint32Array.from(columns.address),
    ordinal: Uint32Array.from(columns.ordinal),
    triangle,
    weights,
    centre: Float64Array.from(columns.centre),
    radiusMm: Float64Array.from(columns.radius),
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

/** Bytes of a table's arrays. */
function tableBytes(table: IHumanSkinMarkTable): number {
  return (
    table.address.byteLength +
    table.ordinal.byteLength +
    table.triangle.byteLength +
    table.weights.byteLength +
    table.centre.byteLength +
    table.radiusMm.byteLength
  );
}

/** Marks with nothing drawn, retaining no array. */
function emptyMarks(
  filter: number | ArrayLike<number>,
  triangleCount: number,
  contrasts: readonly [number, number, number],
): IHumanSkinMarks {
  const none: Int32Array = new Int32Array(0);
  return {
    freckles: table(emptyColumns(), contrasts[0], none),
    moles: table(emptyColumns(), contrasts[1], none),
    acne: table(emptyColumns(), contrasts[2], none),
    filterRadiusMm: filter,
    retainedBytes: 0,
    hasMarks(): boolean {
      return false;
    },
    sample(
      triangle: number,
      _w0: number,
      _w1: number,
      _w2: number,
      out: [number, number, number],
    ): void {
      if (!Number.isInteger(triangle) || triangle < 0 || triangle >= triangleCount)
        throw new RangeError(
          `IHumanSkinMarks.sample: triangle ${triangle} outside the mesh`,
        );
      out.fill(0);
    },
  };
}

/** The freckle field if it requests marks, after checking its ranges. */
function admitFreckles(
  field: IAutoMovieHumanFreckles | undefined,
): IAutoMovieHumanFreckles | null {
  if (field === undefined) return null;
  if (field.density < 0 || field.density > 40)
    throw new RangeError("prepareHumanSkinMarks: freckle density outside [0, 40]");
  if (field.diameterMm < 2 || field.diameterMm > 6)
    throw new RangeError("prepareHumanSkinMarks: freckle diameter outside [2, 6] mm");
  if (field.contrast < 0 || field.contrast > 1)
    throw new RangeError("prepareHumanSkinMarks: freckle contrast outside [0, 1]");
  return field.density === 0 || field.contrast === 0 ? null : field;
}

/** The mole field if it requests marks, after checking its ranges. */
function admitMoles(
  field: IAutoMovieHumanMoles | undefined,
): IAutoMovieHumanMoles | null {
  if (field === undefined) return null;
  if (field.count < 0 || field.count > 200)
    throw new RangeError("prepareHumanSkinMarks: mole count outside [0, 200]");
  if (field.diameterMm < 1 || field.diameterMm > 6)
    throw new RangeError("prepareHumanSkinMarks: mole diameter outside [1, 6] mm");
  const validContrast: boolean = field.contrast >= 0 && field.contrast <= 1;
  if (!validContrast)
    throw new RangeError("prepareHumanSkinMarks: mole contrast outside [0, 1]");
  return field.count === 0 || field.contrast === 0 ? null : field;
}

/** The acne field if it requests marks, after checking its ranges. */
function admitAcne(
  field: IAutoMovieHumanAcne | undefined,
): IAutoMovieHumanAcne | null {
  if (field === undefined) return null;
  if (field.density < 0 || field.density > 10)
    throw new RangeError("prepareHumanSkinMarks: acne density outside [0, 10]");
  if (field.diameterMm < 3 || field.diameterMm > 10)
    throw new RangeError("prepareHumanSkinMarks: acne diameter outside [3, 10] mm");
  if (field.severity < 0 || field.severity > 1)
    throw new RangeError("prepareHumanSkinMarks: acne severity outside [0, 1]");
  return field.density === 0 || field.severity === 0 ? null : field;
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

/**
 * A Poisson count of the given mean, by inversion with sequential search
 * (Devroye 1986, "Non-Uniform Random Variate Generation", X.3). A mean above
 * POISSON_CHUNK_MEAN is split into equal parts drawn at successive counters;
 * independent Poisson parts sum to the Poisson of the whole mean exactly.
 */
function drawPoisson(
  mean: number,
  lo: number,
  hi: number,
  stream: readonly [number, number],
): number {
  const parts: number = Math.ceil(mean / POISSON_CHUNK_MEAN);
  const part: number = mean / parts;
  const zero: number = Math.exp(-part);
  let total: number = 0;
  for (let chunk: number = 0; chunk < parts; ++chunk) {
    const u: number = uniform(
      AutoMovieGeometryRandom.philox4x32([lo, hi, chunk, COUNT_DRAW], stream)[0],
    );
    let k: number = 0;
    let p: number = zero;
    let cdf: number = zero;
    // The probability underflows long before rounding could stall the sum.
    while (u > cdf && p > 0) {
      ++k;
      p *= part / k;
      cdf += p;
    }
    total += k;
  }
  return total;
}

/**
 * Write a canonical barycentric point drawn with density proportional to the
 * linearly interpolated corner weights `wa`, `wb` and `wc`, not all zero.
 */
function place(
  wa: number,
  wb: number,
  wc: number,
  u0: number,
  u1: number,
  u2: number,
  out: [number, number, number],
): void {
  const pick: number = u0 * (wa + wb + wc);
  const corner: number = pick < wa ? 0 : pick < wa + wb ? 1 : 2;
  // The Beta(2, 2) quantile solves 3x^2 - 2x^3 = u; with x = 1/2 + cos(phi),
  // 4cos^3(phi) - 3cos(phi) = cos(3 phi) = 1 - 2u, whose root in [0, 1] takes
  // phi = (acos(1 - 2u) + 4 pi) / 3.
  const raw: number = 0.5 + Math.cos((Math.acos(1 - 2 * u1) + 4 * Math.PI) / 3);
  const x: number = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
  const first: number = (1 - x) * u2;
  const second: number = 1 - x - first;
  if (corner === 0) {
    out[0] = x;
    out[1] = first;
    out[2] = second;
  } else if (corner === 1) {
    out[0] = first;
    out[1] = x;
    out[2] = second;
  } else {
    out[0] = first;
    out[1] = second;
    out[2] = x;
  }
}

/** Radius log-uniform between a sixth and a half of `largest`, millimetres. */
function radiusOf(largest: number, u: number): number {
  return 0.5 * largest * AutoMovieGeometryMath.pow(3, u - 1);
}

/** A 32-bit word as a uniform number strictly inside `(0, 1)`. */
function uniform(word: number): number {
  return (word + 0.5) / 4294967296;
}

/** Philox key's second word selecting the freckle stream. */
const FRECKLE_STREAM: number = 1;

/** Philox key's second word selecting the mole stream. */
const MOLE_STREAM: number = 2;

/** Philox key's second word selecting the inflamed spot stream. */
const ACNE_STREAM: number = 3;

/** Counter's last word for count draws. */
const COUNT_DRAW: number = 0;

/** Counter's last word for centre and freckle size draws. */
const PLACE_DRAW: number = 1;

/** Counter's last word for mole size draws. */
const SIZE_DRAW: number = 2;

/**
 * Largest Poisson mean one inversion draws; a convention bounding the search
 * and keeping `exp(-mean)` far from underflow.
 */
const POISSON_CHUNK_MEAN: number = 32;

/** Square centimetres per square metre. */
const SQUARE_CM_PER_SQUARE_M: number = 10000;

/** Millimetres per metre. */
const MM_PER_M: number = 1000;

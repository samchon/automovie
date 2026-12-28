import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveGrid64,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinGrid64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinGrid64";
import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import { AutoMovieGeometryPchipField64 } from "../../../geometry/curve/AutoMovieGeometryPchipField64";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { locateSpan } from "../../sorted-search/locateSpan";
import { admitNormalizedPhases64 } from "../engineCurve/admitNormalizedPhases64";
import { clone as clone64 } from "../engineCurveMath64/clone";
import type { CurveGrid64Row } from "./CurveGrid64Row";
import type { CurveGrid64SpanFamily } from "./CurveGrid64SpanFamily";

/** Evaluate a cubic Bernstein curve at `t` directly into `out[outOffset..outOffset+2]`. */
function evalCubicInto(
  c0: readonly number[],
  c1: readonly number[],
  c2: readonly number[],
  c3: readonly number[],
  t: number,
  out: Float64Array,
  outOffset: number,
): void {
  if (t === 0) {
    out[outOffset] = c0[0]!;
    out[outOffset + 1] = c0[1]!;
    out[outOffset + 2] = c0[2]!;
    return;
  }
  if (t === 1) {
    out[outOffset] = c3[0]!;
    out[outOffset + 1] = c3[1]!;
    out[outOffset + 2] = c3[2]!;
    return;
  }
  const s: number = 1 - t;
  const s2: number = s * s;
  const t2: number = t * t;
  const b0: number = s2 * s;
  const b1: number = 3 * s2 * t;
  const b2: number = 3 * s * t2;
  const b3: number = t2 * t;
  out[outOffset] = b0 * c0[0]! + b1 * c1[0]! + b2 * c2[0]! + b3 * c3[0]!;
  out[outOffset + 1] = b0 * c0[1]! + b1 * c1[1]! + b2 * c2[1]! + b3 * c3[1]!;
  out[outOffset + 2] = b0 * c0[2]! + b1 * c1[2]! + b2 * c2[2]! + b3 * c3[2]!;
}

/** Tessellate one admitted curve grid. */
export function tessellate(
  input: IAutoMovieCurveGrid64.IInput,
): IAutoMovieResult<IAutoMovieCurveGrid64.IResult, IAutoMovieGeometryError, null> {
  const paths: readonly IAutoMovieCubicBezierCurve64[] = input.paths;
  const rawStations: readonly number[] = input.stations;
  const periodic: boolean = input.period !== undefined;
  const count: number = paths.length;
  const named: boolean = input.name.trim().length !== 0;
  if (!named || !input.topologyDomain.trim())
    return refuseGeometry("surface", "Named grid and physical instance domain required", {
      path: named ? "$input.topologyDomain" : "$input.name",
      value: named ? input.topologyDomain : input.name,
    });
  if (count < (periodic ? 3 : 2) || rawStations.length !== count)
    return refuseGeometry("surface", "Corresponding station paths required", {
      path: "$input.paths",
      value: count,
    });
  if (
    input.resolutionMm <= 0 ||
    !Number.isInteger(input.maxVertices) ||
    input.maxVertices < 4
  )
    return refuseGeometry("surface", "Positive spacing and vertex budget required", {
      path:
        input.resolutionMm <= 0
          ? "$input.resolutionMm"
          : "$input.maxVertices",
      value:
        input.resolutionMm <= 0
          ? input.resolutionMm
          : input.maxVertices,
    });
  // Read stations once into a local typed array so downstream intervals and
  // boundary derivatives never re-read input.stations.
  const stations: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    const s: number = rawStations[i]!;
    stations[i] = s;
    if (i > 0 && s <= stations[i - 1]!)
      return refuseGeometry("surface", "Increasing station coordinates required", {
        path: "$input.stations",
        value: rawStations,
      });
  }
  const period: number = input.period ?? 0;
  if (
    periodic &&
    (period <= 0 ||
      period <= stations[count - 1]! - stations[0]!)
  )
    return refuseGeometry("surface", "Explicit complete station period required", {
      path: "$input.period",
      value: period,
    });
  if (
    input.guides.some(
      (u: number): boolean => u < 0 || u > 1,
    )
  )
    return refuseGeometry("surface", "Normalized guide coordinates required", {
      path: "$input.guides",
      value: input.guides,
    });
  const stationFirstCoord: number = stations[0]!;
  const stationLastCoord: number = stations[count - 1]!;
  const stationEnd: number = periodic
    ? stationFirstCoord + period
    : stationLastCoord;
  if (
    input.stationSamples?.some(
      (x: number): boolean =>
        x < stationFirstCoord || x > stationEnd,
    )
  )
    return refuseGeometry("surface",
      "Additional station samples must lie inside the supported chart",
      { path: "$input.stationSamples", value: input.stationSamples },
    );
  const partitions: number[][] = [];
  let inputSpanCount: number = 0;
  for (const [index, path] of paths.entries()) {
    const address: string = `$input.paths[${index}]`;
    if (!path.name.trim())
      return refuseGeometry("surface", "Explicit curve identity, topology and units required", {
        path: `${address}.name`, value: path.name,
      });
    if (path.closed || path.phaseUnit !== "normalized")
      return refuseGeometry("surface", "Open normalized millimetre cubic paths required", {
        path: address, value: path,
      });
    const spanLen: number = path.spans.length;
    inputSpanCount += spanLen;
    const phases = admitNormalizedPhases64(
      path.phaseIntervals,
      spanLen,
      `${address}.phaseIntervals`,
    );
    if (!phases.success) return phases;
    partitions.push(phases.value);
  }
  function budget(
    reason: string,
    required: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    return refuseGeometry("mesh", reason, {
      path: "$input.maxVertices",
      value: { maximum: input.maxVertices, required },
    });
  }
  const common: number[] = [...new Set(partitions.flat())].sort(
    (a: number, b: number): number => a - b,
  );
  const nets: AutoMovieBernsteinPolynomial64[][] = new Array(count);
  let pathLength: number = 0;
  for (let j: number = 0; j < count; ++j) {
    const srcSpans = paths[j]!.spans;
    const copied: AutoMovieBernsteinPolynomial64[] = new Array(srcSpans.length);
    let len: number = 0;
    for (let s: number = 0; s < srcSpans.length; ++s) {
      const span: AutoMovieCubicBezierControls3 = srcSpans[s]!;
      const p0: AutoMovieVector3Tuple = clone64(span[0]);
      const p1: AutoMovieVector3Tuple = clone64(span[1]);
      const p2: AutoMovieVector3Tuple = clone64(span[2]);
      const p3: AutoMovieVector3Tuple = clone64(span[3]);
      copied[s] = [p0, p1, p2, p3];
      len +=
        hypotBinary64(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) +
        hypotBinary64(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]) +
        hypotBinary64(p3[0] - p2[0], p3[1] - p2[1], p3[2] - p2[2]);
    }
    nets[j] = copied;
    if (len > pathLength) pathLength = len;
  }
  const pathSteps: number = Math.max(
    1,
    Math.ceil(pathLength / input.resolutionMm),
  );
  if (pathSteps + 1 > input.maxVertices)
    return budget("Requested path sampling exceeds vertex budget", pathSteps + 1);
  const us: number[] = [
    ...new Set([
      0,
      1,
      ...input.guides,
      ...Array.from(
        { length: pathSteps + 1 },
        (_: unknown, i: number): number => i / pathSteps,
      ),
    ]),
  ].sort((a: number, b: number): number => a - b);
  const uCount: number = us.length;
  // Every admitted station contributes at least one output row, independently
  // of displacement refinement and additional station samples.
  if (count * uCount > input.maxVertices)
    return budget("Requested station sampling exceeds vertex budget", count * uCount);
  const guides: Set<number> = new Set(input.guides);
  const intervalCount: number = count - (periodic ? 0 : 1);
  const intervalLowers: Float64Array = new Float64Array(intervalCount);
  const intervalUppers: Float64Array = new Float64Array(intervalCount);
  const intervalWidths: Float64Array = new Float64Array(intervalCount);
  for (let j: number = 0; j < intervalCount; ++j) {
    const lo: number = stations[j]!;
    const hi: number = j + 1 < count ? stations[j + 1]! : stationFirstCoord + period;
    intervalLowers[j] = lo;
    intervalUppers[j] = hi;
    intervalWidths[j] = hi - lo;
  }

  // Evaluate each source path once at all sorted `us` with a monotonic span cursor,
  // reusing these samples for both interval displacement bounds and construction lines.
  const sourceSamples: Float64Array = new Float64Array(count * uCount * 3);
  for (let j: number = 0; j < count; ++j) {
    const part: number[] = partitions[j]!;
    const net: AutoMovieBernsteinPolynomial64[] = nets[j]!;
    const lastSpan: number = part.length - 2;
    let k: number = 0;
    const baseOffset: number = j * uCount * 3;
    for (let i: number = 0; i < uCount; ++i) {
      const u: number = us[i]!;
      while (k < lastSpan && u >= part[k + 1]!) ++k;
      const t: number = (u - part[k]!) / (part[k + 1]! - part[k]!);
      const span = net[k]!;
      evalCubicInto(span[0]!, span[1]!, span[2]!, span[3]!, t, sourceSamples, baseOffset + i * 3);
    }
  }

  const rows: CurveGrid64Row[] = [];
  const stationSamples: number[] = [...new Set(input.stationSamples ?? [])]
    .sort((a: number, b: number): number => a - b);
  let nextSample: number = 0;
  for (let j: number = 0; j < intervalCount; j++) {
    const lower: number = intervalLowers[j]!;
    const upper: number = intervalUppers[j]!;
    const width: number = intervalWidths[j]!;
    const nextJ: number = j + 1 < count ? j + 1 : 0;
    const offA: number = j * uCount * 3;
    const offB: number = nextJ * uCount * 3;
    let displacement: number = 0;
    for (let i: number = 0; i < uCount; ++i) {
      const oA: number = offA + i * 3;
      const oB: number = offB + i * 3;
      const d: number = hypotBinary64(
        sourceSamples[oB]! - sourceSamples[oA]!,
        sourceSamples[oB + 1]! - sourceSamples[oA + 1]!,
        sourceSamples[oB + 2]! - sourceSamples[oA + 2]!,
      );
      if (d > displacement) displacement = d;
    }
    const steps: number = Math.max(
      1,
      Math.ceil((3 * displacement) / input.resolutionMm),
    );
    const minimumVertices: number = (rows.length + steps + 1) * uCount;
    if (minimumVertices > input.maxVertices)
      return budget("Requested station sampling exceeds vertex budget", minimumVertices);
    const firstSample: number = nextSample;
    while (
      nextSample < stationSamples.length &&
      stationSamples[nextSample]! < upper
    )
      nextSample++;
    const sampleStations: number[] = [
      ...new Set([
        ...stationSamples.slice(firstSample, nextSample),
        ...Array.from(
          { length: steps },
          (_: unknown, k: number): number =>
            lower + (width * k) / steps,
        ),
      ]),
    ].sort((a: number, b: number): number => a - b);
    const sampledVertices: number = (rows.length +
      sampleStations.length +
      (periodic ? 0 : 1)) *
      uCount;
    if (sampledVertices > input.maxVertices)
      return budget("Additional station sampling exceeds vertex budget", sampledVertices);
    for (const x of sampleStations)
      rows.push({
        interval: j,
        t: (x - lower) / width,
        station: x,
      });
  }
  if (!periodic)
    rows.push({ interval: intervalCount - 1, t: 1, station: stationLastCoord });
  const rowCount: number = rows.length;
  const vertexCount: number = rowCount * uCount;
  const positions: number[] = new Array<number>(vertexCount * 3);
  const normalSums: Float64Array = new Float64Array(vertexCount * 3);
  const incidences: Uint32Array = new Uint32Array(vertexCount);
  const overflowedNormalSums: Uint8Array = new Uint8Array(vertexCount);
  const indices: number[] = [];
  const boundaries: IAutoMovieCurveGrid64.IResult["boundaries"] = {
    pathStart: { positions: [], pathPartials: [], stationPartials: [] },
    pathEnd: { positions: [], pathPartials: [], stationPartials: [] },
    stationFirst: { positions: [], pathPartials: [], stationPartials: [] },
    stationLast: { positions: [], pathPartials: [], stationPartials: [] },
  };
  const lines: IAutoMovieCurveGrid64.IResult["construction"]["lines"] =
    paths.map(
      (
        path: IAutoMovieCubicBezierCurve64,
        j: number,
      ): IAutoMovieCurveGrid64.IResult["construction"]["lines"][number] => {
        const pts: AutoMovieVector3Tuple[] = new Array(uCount);
        const base: number = j * uCount * 3;
        for (let i: number = 0; i < uCount; ++i) {
          const o: number = base + i * 3;
          pts[i] = [
            sourceSamples[o]! * 0.001,
            sourceSamples[o + 1]! * 0.001,
            sourceSamples[o + 2]! * 0.001,
          ];
        }
        return {
          id: path.name,
          closed: false,
          points: pts,
        };
      },
    );

  // Precompute PCHIP station coordinate table once for all spans.
  const pchipCoordinates: number[] = periodic
    ? [-1, 0, 1].flatMap((turn: number): number[] =>
        Array.from(stations, (x: number): number => x + turn * period),
      )
    : Array.from(stations);

  function buildSpan(index: number): CurveGrid64SpanFamily {
    const a: number = common[index]!;
    const b: number = common[index + 1]!;
    const controls: AutoMovieBernsteinPolynomial64[] = new Array(count);
    const values: number[][] = new Array(count);
    for (let j: number = 0; j < count; ++j) {
      const k: number = locateSpan(partitions[j]!, a);
      const start: number = partitions[j]![k]!;
      const width: number = partitions[j]![k + 1]! - start;
      const poly: AutoMovieBernsteinPolynomial64 =
        AutoMovieGeometryBernsteinSubdivision64.restrict(
          nets[j]![k]!,
          (a - start) / width,
          (b - start) / width,
        );
      controls[j] = poly;
      values[j] = [
        poly[0]![0], poly[0]![1], poly[0]![2],
        poly[1]![0], poly[1]![1], poly[1]![2],
        poly[2]![0], poly[2]![1], poly[2]![2],
        poly[3]![0], poly[3]![1], poly[3]![2],
      ];
    }
    const field: AutoMovieGeometryPchipField64 = new AutoMovieGeometryPchipField64(
      pchipCoordinates,
      periodic ? [...values, ...values, ...values] : values,
    );
    const derivOffset: number = periodic ? count : 0;
    const derivatives: AutoMovieBernsteinPolynomial64[] = new Array(count);
    for (let j: number = 0; j < count; ++j) {
      const row = field.derivatives[j + derivOffset]!;
      derivatives[j] = [
        [row[0]!, row[1]!, row[2]!],
        [row[3]!, row[4]!, row[5]!],
        [row[6]!, row[7]!, row[8]!],
        [row[9]!, row[10]!, row[11]!],
      ];
    }
    const grids: AutoMovieBernsteinGrid64[] = new Array(intervalCount);
    for (let j: number = 0; j < intervalCount; ++j) {
      const nextJ: number = j + 1 < count ? j + 1 : 0;
      grids[j] = AutoMovieGeometryBernsteinGrid64.hermite(
        controls[j]!,
        controls[nextJ]!,
        derivatives[j]!,
        derivatives[nextJ]!,
        intervalWidths[j]!,
      );
    }
    return { grids };
  }

  // Reusable flat buffers for one span's row curves (4 cubic controls * 3 coords = 12 floats/row)
  // and boundary v-derivative curves (4 cubic controls * 3 coords = 12 floats/row).
  const rowPolys: Float64Array = new Float64Array(rowCount * 12);
  const rowDvPolys: Float64Array = new Float64Array(rowCount * 12);
  const rowHasDv: Uint8Array = new Uint8Array(rowCount);

  let evaluatedSpans: number = 0;
  let uIndex: number = 0;
  while (uIndex < uCount) {
    const span: number = locateSpan(common, us[uIndex]!);
    const spanStart: number = common[span]!;
    const spanEnd: number = common[span + 1]!;
    const spanWidth: number = spanEnd - spanStart;
    const invSpanWidth: number = 1 / spanWidth;
    let uStop: number = uIndex + 1;
    while (uStop < uCount && locateSpan(common, us[uStop]!) === span) ++uStop;

    const family: CurveGrid64SpanFamily = buildSpan(span);
    evaluatedSpans++;

    const includesPathBoundary: boolean = uIndex === 0 || uStop === uCount;
    const lastRowIndex: number = rowCount - 1;
    // Evaluate each row's cubic Bernstein u-curve ONCE for all u samples in this span.
    for (let r: number = 0; r < rowCount; ++r) {
      const row: CurveGrid64Row = rows[r]!;
      const grid: AutoMovieBernsteinGrid64 = family.grids[row.interval]!;
      const r0 = grid[0]!;
      const r1 = grid[1]!;
      const r2 = grid[2]!;
      const r3 = grid[3]!;
      const base: number = r * 12;
      const vt: number = row.t;
      for (let col: number = 0; col < 4; ++col) {
        evalCubicInto(
          r0[col]!,
          r1[col]!,
          r2[col]!,
          r3[col]!,
          vt,
          rowPolys,
          base + col * 3,
        );
      }
      const needsBoundary: boolean =
        includesPathBoundary || r === 0 || (!periodic && r === lastRowIndex);
      if (needsBoundary) {
        rowHasDv[r] = 1;
        // Differentiate cubic grid in v directly: 3 * invIntervalWidth * (r_{k+1} - r_k),
        // then evaluate the quadratic Bernstein curve at vt.
        const dvScale: number = 3 / intervalWidths[row.interval]!;
        const s: number = 1 - vt;
        const q0: number = s * s * dvScale;
        const q1: number = 2 * s * vt * dvScale;
        const q2: number = vt * vt * dvScale;
        for (let col: number = 0; col < 4; ++col) {
          const p0 = r0[col]!;
          const p1 = r1[col]!;
          const p2 = r2[col]!;
          const p3 = r3[col]!;
          const out: number = base + col * 3;
          rowDvPolys[out] =
            q0 * (p1[0] - p0[0]) + q1 * (p2[0] - p1[0]) + q2 * (p3[0] - p2[0]);
          rowDvPolys[out + 1] =
            q0 * (p1[1] - p0[1]) + q1 * (p2[1] - p1[1]) + q2 * (p3[1] - p2[1]);
          rowDvPolys[out + 2] =
            q0 * (p1[2] - p0[2]) + q1 * (p2[2] - p1[2]) + q2 * (p3[2] - p2[2]);
        }
      } else {
        rowHasDv[r] = 0;
      }
    }

    for (let i: number = uIndex; i < uStop; ++i) {
      const u: number = us[i]!;
      const t: number = (u - spanStart) * invSpanWidth;
      const s: number = 1 - t;
      const s2: number = s * s;
      const t2: number = t * t;
      const b0: number = t === 0 ? 1 : t === 1 ? 0 : s2 * s;
      const b1: number = t === 0 || t === 1 ? 0 : 3 * s2 * t;
      const b2: number = t === 0 || t === 1 ? 0 : 3 * s * t2;
      const b3: number = t === 1 ? 1 : t === 0 ? 0 : t2 * t;
      const duScale: number = 3 * invSpanWidth * 0.001;
      const d0: number = s2 * duScale;
      const d1: number = 2 * s * t * duScale;
      const d2: number = t2 * duScale;
      const isPathStart: boolean = i === 0;
      const isPathEnd: boolean = i === uCount - 1;
      const guide:
        | IAutoMovieCurveGrid64.IResult["construction"]["lines"][number]
        | undefined = guides.has(u)
        ? { id: `${input.name}.guide.${u}`, closed: periodic, points: [] }
        : undefined;

      for (let r: number = 0; r < rowCount; ++r) {
        const base: number = r * 12;
        const px: number =
          (b0 * rowPolys[base]! +
            b1 * rowPolys[base + 3]! +
            b2 * rowPolys[base + 6]! +
            b3 * rowPolys[base + 9]!) *
          0.001;
        const py: number =
          (b0 * rowPolys[base + 1]! +
            b1 * rowPolys[base + 4]! +
            b2 * rowPolys[base + 7]! +
            b3 * rowPolys[base + 10]!) *
          0.001;
        const pz: number =
          (b0 * rowPolys[base + 2]! +
            b1 * rowPolys[base + 5]! +
            b2 * rowPolys[base + 8]! +
            b3 * rowPolys[base + 11]!) *
          0.001;
        const offset: number = (r * uCount + i) * 3;
        positions[offset] = px;
        positions[offset + 1] = py;
        positions[offset + 2] = pz;
        if (guide !== undefined) guide.points.push([px, py, pz]);

        const isStationFirst: boolean = r === 0;
        const isStationLast: boolean = !periodic && r === lastRowIndex;
        if (isPathStart || isPathEnd || isStationFirst || isStationLast) {
          const dux: number =
            d0 * (rowPolys[base + 3]! - rowPolys[base]!) +
            d1 * (rowPolys[base + 6]! - rowPolys[base + 3]!) +
            d2 * (rowPolys[base + 9]! - rowPolys[base + 6]!);
          const duy: number =
            d0 * (rowPolys[base + 4]! - rowPolys[base + 1]!) +
            d1 * (rowPolys[base + 7]! - rowPolys[base + 4]!) +
            d2 * (rowPolys[base + 10]! - rowPolys[base + 7]!);
          const duz: number =
            d0 * (rowPolys[base + 5]! - rowPolys[base + 2]!) +
            d1 * (rowPolys[base + 8]! - rowPolys[base + 5]!) +
            d2 * (rowPolys[base + 11]! - rowPolys[base + 8]!);
          const dvx: number =
            (b0 * rowDvPolys[base]! +
              b1 * rowDvPolys[base + 3]! +
              b2 * rowDvPolys[base + 6]! +
              b3 * rowDvPolys[base + 9]!) *
            0.001;
          const dvy: number =
            (b0 * rowDvPolys[base + 1]! +
              b1 * rowDvPolys[base + 4]! +
              b2 * rowDvPolys[base + 7]! +
              b3 * rowDvPolys[base + 10]!) *
            0.001;
          const dvz: number =
            (b0 * rowDvPolys[base + 2]! +
              b1 * rowDvPolys[base + 5]! +
              b2 * rowDvPolys[base + 8]! +
              b3 * rowDvPolys[base + 11]!) *
            0.001;
          if (isPathStart) {
            boundaries.pathStart.positions.push([px, py, pz]);
            boundaries.pathStart.pathPartials.push([dux, duy, duz]);
            boundaries.pathStart.stationPartials.push([dvx, dvy, dvz]);
          }
          if (isPathEnd) {
            boundaries.pathEnd.positions.push([px, py, pz]);
            boundaries.pathEnd.pathPartials.push([dux, duy, duz]);
            boundaries.pathEnd.stationPartials.push([dvx, dvy, dvz]);
          }
          if (isStationFirst) {
            boundaries.stationFirst.positions.push([px, py, pz]);
            boundaries.stationFirst.pathPartials.push([dux, duy, duz]);
            boundaries.stationFirst.stationPartials.push([dvx, dvy, dvz]);
          }
          if (isStationLast) {
            boundaries.stationLast.positions.push([px, py, pz]);
            boundaries.stationLast.pathPartials.push([dux, duy, duz]);
            boundaries.stationLast.stationPartials.push([dvx, dvy, dvz]);
          }
        }
      }
      if (guide !== undefined) lines.push(guide);
    }
    uIndex = uStop;
  }

  let omittedZeroAreaTriangles: number = 0;
  let minimumTriangleAreaMm2: number = Number.MAX_VALUE;
  function accumulateVertexNormal(
    index: number,
    nx: number,
    ny: number,
    nz: number,
  ): void {
    incidences[index] = incidences[index]! + 1;
    const o: number = index * 3;
    const sx: number = normalSums[o]! + nx;
    const sy: number = normalSums[o + 1]! + ny;
    const sz: number = normalSums[o + 2]! + nz;
    normalSums[o] = sx;
    normalSums[o + 1] = sy;
    normalSums[o + 2] = sz;
    // Detects overflow of this code's own normal sum, not an invalid
    // input, before an opposite infinity can meet it.
    if (
      AutoMovieGeometryMath.overflowsBinary64(sx) ||
      AutoMovieGeometryMath.overflowsBinary64(sy) ||
      AutoMovieGeometryMath.overflowsBinary64(sz)
    )
      overflowedNormalSums[index] = 1;
  }
  function emit(a: number, b: number, c: number): void {
    const oa: number = a * 3;
    const ob: number = b * 3;
    const oc: number = c * 3;
    const pax: number = positions[oa]!;
    const pay: number = positions[oa + 1]!;
    const paz: number = positions[oa + 2]!;
    const abx: number = positions[ob]! - pax;
    const aby: number = positions[ob + 1]! - pay;
    const abz: number = positions[ob + 2]! - paz;
    const acx: number = positions[oc]! - pax;
    const acy: number = positions[oc + 1]! - pay;
    const acz: number = positions[oc + 2]! - paz;
    const p0: number = aby * acz;
    const p1: number = abz * acy;
    const p2: number = abz * acx;
    const p3: number = abx * acz;
    const p4: number = abx * acy;
    const p5: number = aby * acx;
    // Detects overflow of this code's own edges and products before opposite
    // infinities can meet.
    if (
      AutoMovieGeometryMath.overflowsBinary64(abx) ||
      AutoMovieGeometryMath.overflowsBinary64(aby) ||
      AutoMovieGeometryMath.overflowsBinary64(abz) ||
      AutoMovieGeometryMath.overflowsBinary64(acx) ||
      AutoMovieGeometryMath.overflowsBinary64(acy) ||
      AutoMovieGeometryMath.overflowsBinary64(acz) ||
      AutoMovieGeometryMath.overflowsBinary64(p0) ||
      AutoMovieGeometryMath.overflowsBinary64(p1) ||
      AutoMovieGeometryMath.overflowsBinary64(p2) ||
      AutoMovieGeometryMath.overflowsBinary64(p3) ||
      AutoMovieGeometryMath.overflowsBinary64(p4) ||
      AutoMovieGeometryMath.overflowsBinary64(p5)
    ) {
      omittedZeroAreaTriangles++;
      return;
    }
    const nx: number = p0 - p1;
    const ny: number = p2 - p3;
    const nz: number = p4 - p5;
    const magnitude: number = hypotBinary64(nx, ny, nz);
    // The upper test detects overflow of this code's own cross product, not
    // an invalid input.
    if (magnitude === 0 || magnitude === Infinity) {
      omittedZeroAreaTriangles++;
      return;
    }
    const area: number = magnitude * 500000;
    // Detects overflow of this code's own area scaling, not an invalid input.
    if (area === Infinity)
      throw new Error("Generated triangle area must remain finite");
    if (area < minimumTriangleAreaMm2) minimumTriangleAreaMm2 = area;
    indices.push(a, b, c);
    accumulateVertexNormal(a, nx, ny, nz);
    accumulateVertexNormal(b, nx, ny, nz);
    accumulateVertexNormal(c, nx, ny, nz);
  }
  const rowLimit: number = rowCount - (periodic ? 0 : 1);
  for (let r: number = 0; r < rowLimit; r++) {
    const rowBase: number = r * uCount;
    const nextRowBase: number = (r + 1 === rowCount ? 0 : r + 1) * uCount;
    for (let i: number = 0; i < uCount - 1; i++) {
      const a: number = rowBase + i;
      const c: number = nextRowBase + i;
      emit(a, a + 1, c);
      emit(a + 1, c + 1, c);
    }
  }
  const normals: number[] = new Array<number>(positions.length);
  let unresolvedVertexNormals: number = 0;
  let isolatedVertices: number = 0;
  let overflowedNormalSumCount: number = 0;
  for (let i: number = 0; i < vertexCount; i++) {
    const o: number = i * 3;
    const nx: number = normalSums[o]!;
    const ny: number = normalSums[o + 1]!;
    const nz: number = normalSums[o + 2]!;
    // Overflow of this code's own normal sums or norms, never an invalid
    // input, leaves such vertices a zero normal.
    const finite: boolean = overflowedNormalSums[i] === 0;
    const length: number = finite ? hypotBinary64(nx, ny, nz) : Infinity;
    const regular: boolean = length > 0 && length !== Infinity;
    if (!regular) {
      unresolvedVertexNormals++;
      if (length === Infinity) overflowedNormalSumCount++;
      if (incidences[i] === 0) isolatedVertices++;
      normals[o] = 0;
      normals[o + 1] = 0;
      normals[o + 2] = 0;
    } else {
      normals[o] = nx / length;
      normals[o + 1] = ny / length;
      normals[o + 2] = nz / length;
    }
  }
  const mesh: IAutoMovieMesh = {
    positions,
    indices,
    normals,
    uvs: null,
    skin: null,
    physicalVertices: {
      sources: Array.from(
        { length: vertexCount },
        (_: unknown, id: number): { domain: string; id: number } => ({
          domain: input.topologyDomain,
          id,
        }),
      ),
      vertices: Array.from(
        { length: vertexCount },
        (_: unknown, i: number): number => i,
      ),
    },
  };
  if (periodic)
    boundaries.stationLast = {
      positions: boundaries.stationFirst.positions.map(clone64),
      pathPartials: boundaries.stationFirst.pathPartials.map(clone64),
      stationPartials: boundaries.stationFirst.stationPartials.map(clone64),
    };
  const value: IAutoMovieCurveGrid64.IResult = {
    mesh,
    construction: { units: "m", lines },
    boundaries,
    parameters: {
      path: us,
      station: rows.map((row: CurveGrid64Row): number => row.station),
    },
    counts: {
      paths: count,
      inputSpans: inputSpanCount,
      commonSpans: common.length - 1,
      evaluatedSpans,
      vertices: vertexCount,
      triangles: indices.length / 3,
      omittedZeroAreaTriangles,
      unresolvedVertexNormals,
      isolatedVertices,
      overflowedNormalSums: overflowedNormalSumCount,
      minimumTriangleAreaMm2,
    },
  };
  return { success: true, value };
}

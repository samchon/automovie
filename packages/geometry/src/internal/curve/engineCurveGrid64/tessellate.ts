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

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { differentiateBernsteinGrid } from "../../bernstein-polynomials/differentiateBernsteinGrid";
import { evaluateBernsteinGrid } from "../../bernstein-polynomials/evaluateBernsteinGrid";
import { evaluateBernsteinVector } from "../../bernstein-polynomials/evaluateBernsteinVector";
import { prepareBernsteinHermiteGrid } from "../../bernstein-polynomials/prepareBernsteinHermiteGrid";
import { scaleBernsteinVector } from "../../bernstein-polynomials/scaleBernsteinVector";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { measurePchipSecant } from "../../curve-interpolation/measurePchipSecant";
import { resolvePchipPeriodicRowSlopes } from "../../curve-interpolation/resolvePchipPeriodicRowSlopes";
import { resolvePchipRowSlopes } from "../../curve-interpolation/resolvePchipRowSlopes";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { hasTriangleArea } from "../../triangle-geometry/hasTriangleArea";
import { admitNormalizedPhases64 } from "../engineCurve/admitNormalizedPhases64";
import { clone } from "../engineCurveMath64/clone";
import { cubic } from "../engineCurveMath64/cubic";
import { derivative } from "../engineCurveMath64/derivative";
import { partition } from "../engineCurveMath64/partition";
import { overflowsCurveVectors } from "../overflowsCurveVectors";
import type { CurveGrid64Row } from "./CurveGrid64Row";
import type { CurveGrid64SpanFamily } from "./CurveGrid64SpanFamily";

/** Measure the distance between two neighbouring controls. */
function spread(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): number {
  return hypotBinary64(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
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
  const intervalCount: number = count - (periodic ? 0 : 1);
  const intervalWidths: number[] = new Array<number>(intervalCount);
  for (let j: number = 0; j < intervalCount; ++j) {
    const closing: boolean = j + 1 === count;
    const width: number = (closing ? stationEnd : stations[j + 1]!) - stations[j]!;
    // Detects overflow or complete cancellation of this code's own station
    // sums, not an invalid input.
    if (width <= 0 || width === Infinity)
      return refuseGeometry("surface", "Station intervals must have representable widths", {
        path: closing ? "$input.period" : "$input.stations",
        value: closing ? period : rawStations,
      });
    intervalWidths[j] = width;
  }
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
  /** Refuse a station interval too short for the change between its paths. */
  function refuseRate(
    interval: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    const next: number = interval + 1 < count ? interval + 1 : 0;
    return refuseGeometry("surface", "Path changes per station unit must be representable", {
      path: next === 0 ? "$input.period" : "$input.stations",
      value: {
        interval,
        width: intervalWidths[interval],
        paths: [paths[interval]!.name, paths[next]!.name],
      },
      fix: "Widen the interval or use a station unit in which the paths change by a representable amount.",
    });
  }
  /** Find the first interval whose secants leave binary64. */
  function steepInterval(stationControls: readonly AutoMovieBernsteinPolynomial64[]): number {
    return intervalWidths.findIndex((width: number, j: number): boolean => {
      const next: AutoMovieBernsteinPolynomial64 = stationControls[j + 1 < count ? j + 1 : 0]!;
      return stationControls[j]!.some((control: AutoMovieVector3Tuple, col: number): boolean =>
        control.some((value: number, axis: number): boolean =>
          AutoMovieGeometryMath.overflowsBinary64(
            measurePchipSecant(value, next[col]![axis]!, width),
          ),
        ),
      );
    });
  }
  const common: number[] = [...new Set(partitions.flat())].sort(
    (a: number, b: number): number => a - b,
  );
  // Every station and every original span boundary contributes at least one
  // row or column, so a refused grid costs no interpolation.
  if (count * common.length > input.maxVertices)
    return budget("Requested path sampling exceeds vertex budget", count * common.length);
  // Cut every path at the common boundaries. Every span boundary of a path is
  // one of them, so each span divides into whole common spans.
  const cuts: AutoMovieBernsteinPolynomial64[][] = paths.map(
    (path: IAutoMovieCubicBezierCurve64, j: number): AutoMovieBernsteinPolynomial64[] => {
      let at: number = 0;
      return path.spans.flatMap(
        (span: AutoMovieCubicBezierControls3, k: number): AutoMovieBernsteinPolynomial64[] => {
          const end: number = partitions[j]![k + 1]!;
          const widths: number[] = [];
          for (; common[at]! < end; ++at) widths.push(common[at + 1]! - common[at]!);
          return partition(span, widths, true);
        },
      );
    },
  );

  // Interpolate the stations over every common span. A cubic's derivative is at
  // most three times its largest control difference, so the nets alone bound the
  // spacing along both parameters at every point of the surface.
  const spanCount: number = common.length - 1;
  const families: CurveGrid64SpanFamily[] = new Array<CurveGrid64SpanFamily>(spanCount);
  const pathSteps: number[] = new Array<number>(spanCount);
  const stationSpreads: Float64Array = new Float64Array(intervalCount);
  /** Count the uniform steps that keep a cubic's samples within the spacing. */
  function stepsWithin(largestSpread: number): number {
    return Math.max(1, Math.ceil(3 * (largestSpread / input.resolutionMm)));
  }
  let pathSamples: number = 1;
  for (let span: number = 0; span < spanCount; ++span) {
    const controls: AutoMovieBernsteinPolynomial64[] = cuts.map(
      (pieces: AutoMovieBernsteinPolynomial64[]): AutoMovieBernsteinPolynomial64 =>
        pieces[span]!,
    );
    const derivatives: AutoMovieBernsteinPolynomial64[] | null = periodic
      ? resolvePchipPeriodicRowSlopes(intervalWidths, controls)
      : resolvePchipRowSlopes(intervalWidths, controls);
    if (derivatives === null) return refuseRate(steepInterval(controls));
    // An end rule can exceed its secant, so only the ends of an open grid can
    // still overflow.
    if (!periodic) {
      if (overflowsCurveVectors(derivatives[0]!)) return refuseRate(0);
      if (overflowsCurveVectors(derivatives[count - 1]!)) return refuseRate(intervalCount - 1);
    }
    const grids: AutoMovieBernsteinGrid64[] =
      new Array<AutoMovieBernsteinGrid64>(intervalCount);
    let pathSpread: number = 0;
    for (let j: number = 0; j < intervalCount; ++j) {
      const next: number = j + 1 < count ? j + 1 : 0;
      const grid: AutoMovieBernsteinGrid64 = prepareBernsteinHermiteGrid(
        controls[j]!,
        controls[next]!,
        derivatives[j]!,
        derivatives[next]!,
        intervalWidths[j]!,
      );
      // The spacing is in millimetres and the output in metres.
      grids[j] = grid.map(
        (row: AutoMovieBernsteinPolynomial64): AutoMovieBernsteinPolynomial64 =>
          scaleBernsteinVector(row, 0.001),
      );
      // The last row of a grid is the first row of the following one. A control
      // that overflowed is infinitely far from the finite row beside it, so the
      // station budget refuses it whatever its own row compares to.
      const ownRows: number = !periodic && j === intervalCount - 1 ? 4 : 3;
      for (let r: number = 0; r < ownRows; ++r)
        for (let col: number = 0; col < 3; ++col) {
          const along: number = spread(grid[r]![col]!, grid[r]![col + 1]!);
          if (along > pathSpread) pathSpread = along;
        }
      for (let r: number = 0; r < 3; ++r)
        for (let col: number = 0; col < 4; ++col) {
          const across: number = spread(grid[r]![col]!, grid[r + 1]![col]!);
          if (across > stationSpreads[j]!) stationSpreads[j] = across;
        }
    }
    families[span] = { grids };
    pathSteps[span] = stepsWithin(pathSpread);
    pathSamples += pathSteps[span]!;
    if (pathSamples > input.maxVertices)
      return budget("Requested path sampling exceeds vertex budget", pathSamples);
  }
  const us: number[] = [
    ...new Set([
      ...input.guides,
      ...pathSteps.flatMap((steps: number, span: number): number[] => {
        const start: number = common[span]!;
        const width: number = common[span + 1]! - start;
        return Array.from(
          { length: steps },
          (_: unknown, k: number): number => start + (width * k) / steps,
        );
      }),
      1,
    ]),
  ].sort((a: number, b: number): number => a - b);
  const uCount: number = us.length;
  // Every admitted station contributes at least one output row, independently
  // of refinement and additional station samples.
  if (count * uCount > input.maxVertices)
    return budget("Requested station sampling exceeds vertex budget", count * uCount);
  const guides: Set<number> = new Set(input.guides);

  // An open grid ends with one row beyond its last interval.
  const closingRows: number = periodic ? 0 : 1;
  const rows: CurveGrid64Row[] = [];
  // The row of each path. An interval's first sample is its own station.
  const stationRows: number[] = [];
  const stationSamples: number[] = [...new Set(input.stationSamples ?? [])]
    .sort((a: number, b: number): number => a - b);
  let nextSample: number = 0;
  for (let j: number = 0; j < intervalCount; j++) {
    const lower: number = stations[j]!;
    const upper: number = j + 1 < count ? stations[j + 1]! : stationEnd;
    const width: number = intervalWidths[j]!;
    const steps: number = stepsWithin(stationSpreads[j]!);
    const minimumVertices: number = (rows.length + steps + closingRows) * uCount;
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
          (_: unknown, k: number): number => {
            const product: number = width * k;
            // A wide chart can overflow the numerator even when its offset fits.
            return lower + (product === Infinity ? width * (k / steps) : product / steps);
          },
        ),
      ]),
    ]
      // A step can round up to the next station, which owns that row.
      .filter((x: number): boolean => x < upper)
      .sort((a: number, b: number): number => a - b);
    const sampledVertices: number =
      (rows.length + sampleStations.length + closingRows) * uCount;
    if (sampledVertices > input.maxVertices)
      return budget("Additional station sampling exceeds vertex budget", sampledVertices);
    stationRows.push(rows.length);
    for (const x of sampleStations)
      rows.push({
        interval: j,
        t: (x - lower) / width,
        station: x,
      });
  }
  if (!periodic) {
    stationRows.push(rows.length);
    rows.push({ interval: intervalCount - 1, t: 1, station: stationLastCoord });
  }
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
  const guideLines: IAutoMovieCurveGrid64.IResult["construction"]["lines"] = [];

  let uIndex: number = 0;
  for (let span: number = 0; span < spanCount; ++span) {
    const spanStart: number = common[span]!;
    const spanEnd: number = common[span + 1]!;
    const spanWidth: number = spanEnd - spanStart;
    let uStop: number = uIndex + 1;
    while (
      uStop < uCount &&
      (span === spanCount - 1 || us[uStop]! < spanEnd)
    )
      ++uStop;

    const family: CurveGrid64SpanFamily = families[span]!;

    const includesPathBoundary: boolean = uIndex === 0 || uStop === uCount;
    const lastRowIndex: number = rowCount - 1;
    // Each row's path cubic serves every sample of this span.
    const rowPaths: AutoMovieBernsteinPolynomial64[] = rows.map(
      (row: CurveGrid64Row): AutoMovieBernsteinPolynomial64 =>
        evaluateBernsteinGrid(family.grids[row.interval]!, row.t),
    );
    // Only boundary rows need their rate across the paths.
    const rowRates: AutoMovieBernsteinPolynomial64[] =
      new Array<AutoMovieBernsteinPolynomial64>(rowCount);
    let rates: AutoMovieBernsteinGrid64 = [];
    let ratedInterval: number = -1;
    for (let r: number = 0; r < rowCount; ++r) {
      if (!includesPathBoundary && r !== 0 && (periodic || r !== lastRowIndex)) continue;
      const row: CurveGrid64Row = rows[r]!;
      if (row.interval !== ratedInterval) {
        rates = differentiateBernsteinGrid(family.grids[row.interval]!);
        ratedInterval = row.interval;
      }
      rowRates[r] = evaluateBernsteinGrid(rates, row.t);
    }

    for (let i: number = uIndex; i < uStop; ++i) {
      const u: number = us[i]!;
      const t: number = (u - spanStart) / spanWidth;
      const isPathStart: boolean = i === 0;
      const isPathEnd: boolean = i === uCount - 1;
      const guide:
        | IAutoMovieCurveGrid64.IResult["construction"]["lines"][number]
        | undefined = guides.has(u)
        ? { id: `${input.name}.guide.${u}`, closed: periodic, points: [] }
        : undefined;

      for (let r: number = 0; r < rowCount; ++r) {
        const rowPath: AutoMovieBernsteinPolynomial64 = rowPaths[r]!;
        const position: AutoMovieVector3Tuple = cubic(rowPath, t);
        const offset: number = (r * uCount + i) * 3;
        positions[offset] = position[0];
        positions[offset + 1] = position[1];
        positions[offset + 2] = position[2];
        if (guide !== undefined) guide.points.push(position);

        const isStationFirst: boolean = r === 0;
        const isStationLast: boolean = !periodic && r === lastRowIndex;
        if (isPathStart || isPathEnd || isStationFirst || isStationLast) {
          const pathPartial: AutoMovieVector3Tuple = derivative(rowPath, t, spanWidth);
          if (overflowsCurveVectors([pathPartial]))
            return refuseGeometry("surface", "Path partials must be representable", {
              path: "$input.paths",
              value: { span: [spanStart, spanEnd], station: rows[r]!.station },
              fix: "Widen the phase interval of this span or reduce the distance it covers.",
            });
          const intervalWidth: number = intervalWidths[rows[r]!.interval]!;
          const rate: AutoMovieVector3Tuple = evaluateBernsteinVector(rowRates[r]!, t);
          // Dividing last keeps the partial over a width whose reciprocal
          // overflows. In metres it is a few thousandths of secants and slopes
          // that were admitted in millimetres, so it cannot overflow itself.
          const stationPartial: AutoMovieVector3Tuple = [
            rate[0] / intervalWidth,
            rate[1] / intervalWidth,
            rate[2] / intervalWidth,
          ];
          const edges: IAutoMovieCurveGrid64.IBoundarySamples[] = [];
          if (isPathStart) edges.push(boundaries.pathStart);
          if (isPathEnd) edges.push(boundaries.pathEnd);
          if (isStationFirst) edges.push(boundaries.stationFirst);
          if (isStationLast) edges.push(boundaries.stationLast);
          for (const edge of edges) {
            edge.positions.push(clone(position));
            edge.pathPartials.push(clone(pathPartial));
            edge.stationPartials.push(clone(stationPartial));
          }
        }
      }
      if (guide !== undefined) guideLines.push(guide);
    }
    uIndex = uStop;
  }
  // A path is the mesh row of its own station, so its line needs no evaluation.
  const pathLines: typeof guideLines = paths.map(
    (path: IAutoMovieCubicBezierCurve64, j: number): (typeof guideLines)[number] => ({
      id: path.name,
      closed: false,
      points: us.map((_: number, i: number): AutoMovieVector3Tuple => {
        const o: number = (stationRows[j]! * uCount + i) * 3;
        return [positions[o]!, positions[o + 1]!, positions[o + 2]!];
      }),
    }),
  );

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
    // The first test detects overflow of this code's own cross product, not
    // an invalid input. The corners decide whether an area exists, because the
    // rounded product can vanish over a real face or remain over a line.
    if (magnitude === Infinity || !hasTriangleArea(positions, oa, ob, oc)) {
      omittedZeroAreaTriangles++;
      return;
    }
    // An area that overflows in square millimetres cannot be the smallest, and
    // one that underflows is still positive.
    const area: number = Math.max(Number.MIN_VALUE, magnitude * 500000);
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
      positions: boundaries.stationFirst.positions.map(clone),
      pathPartials: boundaries.stationFirst.pathPartials.map(clone),
      stationPartials: boundaries.stationFirst.stationPartials.map(clone),
    };
  const value: IAutoMovieCurveGrid64.IResult = {
    mesh,
    construction: { units: "m", lines: [...pathLines, ...guideLines] },
    boundaries,
    parameters: {
      path: us,
      station: rows.map((row: CurveGrid64Row): number => row.station),
    },
    counts: {
      paths: count,
      inputSpans: inputSpanCount,
      commonSpans: spanCount,
      evaluatedSpans: spanCount,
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

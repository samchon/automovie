import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGridSolidMeshGrid } from "../../geometry/curve/IAutoMovieGridSolidMeshGrid";
import { AutoMovieGeometrySolidMeshAuthorities } from "../../geometry/solid/AutoMovieGeometrySolidMeshAuthorities";
import { AutoMovieGeometrySolidMeshConstraints } from "../../geometry/solid/AutoMovieGeometrySolidMeshConstraints";
import { AutoMovieGeometrySolidMeshLoop } from "../../geometry/solid/AutoMovieGeometrySolidMeshLoop";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieGridSolidMeshSample } from "../../geometry/solid/IAutoMovieGridSolidMeshSample";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshLoop } from "../../geometry/solid/IAutoMovieSolidMeshLoop";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidCycleOperations from "../../operations/AutoMovieGeometrySolidCycleOperations";
import * as AutoMovieGeometrySortedSearchOperations from "../../operations/AutoMovieGeometrySortedSearchOperations";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { GRID_SOLID_MESH_BEND } from "./GRID_SOLID_MESH_BEND";
import { GRID_SOLID_MESH_DIAGONAL_ROUNDING } from "./GRID_SOLID_MESH_DIAGONAL_ROUNDING";
import type { IGridSolidMeshCut } from "./IGridSolidMeshCut";
import type { IGridSolidMeshSums } from "./IGridSolidMeshSums";
import type { ISolidGridReadings } from "./ISolidGridReadings";
import { domainSolidMesh } from "./domainSolidMesh";
import { gridSolidMeshBend } from "./gridSolidMeshBend";
import { gridSolidMeshRegular } from "./gridSolidMeshRegular";
import { gridSolidMeshTouches } from "./gridSolidMeshTouches";
import { hypotBinary64 } from "../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidCyclePreparePolyline = AutoMovieGeometrySolidCycleOperations.solidCyclePreparePolyline;
const locateSpan = AutoMovieGeometrySortedSearchOperations.locateSpan;

export function gridSolidMesh(
  mesh: IAutoMovieSolidMesh.IMesh,
  input: IAutoMovieSolidMesh.IFace,
  sampled?: ISolidGridReadings,
): IAutoMovieResult<IAutoMovieGridSolidMeshGrid | null, IAutoMovieGeometryError, null> {
  const { surface, stations, phases, loops }: IAutoMovieSolidMesh.IFace = input;
  const period: number | undefined = surface.period;
  if (
    mesh.positions.length % 3 !== 0 ||
    mesh.coordinates.length !== mesh.positions.length
  )
    return refuseGeometry("mesh", "face requires aligned indexed position/chart buffers");
  if (
    (period !== undefined && period <= 0) ||
    (surface.orientation !== 1 && surface.orientation !== -1)
  )
    return refuseGeometry("mesh", "face needs a positive period and a declared orientation sign");
  if (
    stations.some(
      (value: number, k: number): boolean => k > 0 && value <= stations[k - 1]!,
    ) ||
    phases.some(
      (value: number, k: number): boolean => k > 0 && value <= phases[k - 1]!,
    )
  )
    return refuseGeometry("mesh", "face grid needs strictly increasing coordinates");
  if (stations.length < 2 || phases.length < 2)
    return { success: true, value: null };
  if (
    period !== undefined &&
    (phases.length < 3 || phases[phases.length - 1]! - phases[0]! >= period)
  )
    return refuseGeometry("mesh", "periodic face needs at least three phases inside one unrepeated period");
  const base: number = mesh.positions.length / 3;
  const chart: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map();
  const collected: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[], IAutoMovieGeometryError, null> =
    AutoMovieGeometrySolidMeshAuthorities.collect(mesh, loops, chart, period);
  if (!collected.success) return collected;
  const trim: IAutoMovieSolidMeshConstraints.ISegment[] = collected.value;
  const authorityResult: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[], IAutoMovieGeometryError, null> = AutoMovieGeometrySolidMeshAuthorities.domainSegments(
    mesh,
    input,
    chart,
    period,
  );
  if (!authorityResult.success) return authorityResult;
  const domainAuthorities: IAutoMovieSolidMeshConstraints.ISegment[] =
    authorityResult.value;
  const barriers: IAutoMovieSolidMeshConstraints.ISegment[] =
    domainAuthorities.length === 0 ? trim : [...trim, ...domainAuthorities];
  // Consume the tangents before the source overwrites them on the next
  // read. The trim margin and uniform metric share the two tangent norms.
  const points: AutoMovieVector3Tuple[][] = [];
  const dv: number[] = new Array<number>(phases.length);
  for (let j: number = 0; j < phases.length; ++j) {
    const next: number =
      phases[j + 1] ??
      (period === undefined ? phases[j - 1]! : phases[0]! + period);
    dv[j] = Math.abs(next - phases[j]!);
  }
  const classify: IAutoMovieSolidMeshLoop.Classifier | undefined =
    loops.length === 0
      ? undefined
      : AutoMovieGeometrySolidMeshLoop.prepare(loops, period);
  const kept: boolean[][] | undefined = classify === undefined ? undefined : [];
  const zero: AutoMovieVector3Tuple = [0, 0, 0];
  const scratchJet: IAutoMovieSolidSurface.IJet = {
    p: zero,
    u: zero,
    v: zero,
    uu: zero,
    uv: zero,
    vv: zero,
  };
  const readJet1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = surface.jet1;
  // George and Borouchaki (1998), Delaunay Triangulation and Meshing.
  // Accumulate the uniform metric in station then phase order.
  let first: number = 0;
  let second: number = 0;
  // Display budgets can alter either axis after the blend was admitted.
  // Never substitute a nearby phase or even a one-ULP endpoint.
  const samePhases: boolean =
    sampled !== undefined && sampled.phases.length === phases.length &&
    phases.every((v: number, i: number): boolean => Object.is(v, sampled.phases[i]));
  for (let i: number = 0; i < stations.length; ++i) {
    const u: number = stations[i]!;
    const prepared: readonly ISolidSurfaceJet1[] | undefined =
      samePhases && sampled !== undefined && Object.is(u, sampled.stations[i])
        ? sampled.jets
        : undefined;
    const phaseCount: number = phases.length;
    const row: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(
      phaseCount,
    );
    const accepted: boolean[] | undefined =
      kept === undefined ? undefined : new Array<boolean>(phaseCount);
    const du: number = Math.min(
      i > 0 ? Math.abs(stations[i - 1]! - u) : Infinity,
      i + 1 < stations.length ? Math.abs(stations[i + 1]! - u) : Infinity,
    );
    const rowOffset: number = i * phaseCount;
    for (let j: number = 0; j < phaseCount; ++j) {
      const v: number = phases[j]!;
      let jet: ISolidSurfaceJet1;
      if (prepared !== undefined) jet = prepared[rowOffset + j]!;
      else {
        const read: IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> =
          readJet1 !== undefined ? readJet1(u, v) : surface.jet(u, v);
        if (!read.success) return read;
        jet = read.value;
      }
      const error: ReturnType<typeof gridSolidMeshRegular> =
        gridSolidMeshRegular(jet);
      if (error) return error;
      row[j] = [jet.p[0], jet.p[1], jet.p[2]];
      const speedU: number = hypotBinary64(jet.u[0], jet.u[1], jet.u[2]);
      const speedV: number = hypotBinary64(jet.v[0], jet.v[1], jet.v[2]);
      first += speedU * speedU;
      second += speedV * speedV;
      if (accepted !== undefined && classify !== undefined) {
        scratchJet.u = jet.u;
        scratchJet.v = jet.v;
        const margin: number = 0.5 * Math.min(speedU * du, speedV * dv[j]!);
        accepted[j] = classify(u, v, scratchJet, margin);
      }
    }
    if (accepted !== undefined) kept!.push(accepted);
    points.push(row);
  }
  // A grid without second-direction jets has a zero metric, or none at all
  // when it has no first-direction jets either.
  if (second === 0)
    return refuseGeometry("mesh", "face grid has no representable uniform metric");
  const metric: number = Math.sqrt(second / first);
  const samples: Map<number, IAutoMovieGridSolidMeshSample> = new Map();
  const reserved: Map<number, number> = new Map();
  // Source authorities key their exact chart coordinates in nested numeric
  // maps, never strings: double keys compare exactly under the maps'
  // SameValueZero, as the joined decimal strings did, `-0` with `0` and `NaN`
  // with `NaN` alike.
  const authorities: Map<number, Map<number, number>> = new Map();
  function coordinatePhase(v: number): number {
    return period === undefined
      ? v
      : v - period * Math.floor((v - phases[0]!) / period);
  }
  for (const [id, point] of chart) {
    const u: number = point[0];
    const v: number = coordinatePhase(point[1]);
    let row: Map<number, number> | undefined = authorities.get(u);
    if (row === undefined) authorities.set(u, (row = new Map()));
    const known: number | undefined = row.get(v);
    if (known !== undefined && known !== id)
      return refuseGeometry("mesh", "face has coincident distinct source authorities");
    row.set(v, id);
  }
  function at(i: number, j: number): number {
    const column: number = j % phases.length;
    const key: number = i * phases.length + column;
    const previous: number | undefined = reserved.get(key);
    if (previous !== undefined) return previous;
    const point: Readonly<AutoMovieVector2Tuple> = [
      stations[i]!,
      phases[column]!,
    ];
    const authority: number | undefined = authorities
      .get(point[0])
      ?.get(coordinatePhase(point[1]));
    const id: number = authority ?? base + samples.size;
    if (authority === undefined) {
      samples.set(id, { point: points[i]![column]!, chart: point });
      chart.set(id, point);
    }
    reserved.set(key, id);
    return id;
  }

  // A quadrilateral's own first fundamental form: the least-squares linear map from its four chart points to their skin points about
  // their centroids, `J = (sum dX dC^T)(sum dC dC^T)^-1`, read as the shear and scale of `J^T J` over its first entry.
  const meshPositions: readonly number[] = mesh.positions;
  function local(
    ids: readonly number[],
    charts: readonly Readonly<AutoMovieVector2Tuple>[],
  ): IAutoMovieSolidMeshPlan.IMetric {
    const n: number = charts.length;
    let cu: number = 0;
    let cv: number = 0;
    let m0: number = 0;
    let m1: number = 0;
    let m2: number = 0;
    for (let k: number = 0; k < n; ++k) {
      const id: number = ids[k]!;
      let x0: number;
      let x1: number;
      let x2: number;
      if (id < base) {
        const off: number = 3 * id;
        x0 = meshPositions[off]!;
        x1 = meshPositions[off + 1]!;
        x2 = meshPositions[off + 2]!;
      } else {
        const sample: IAutoMovieGridSolidMeshSample | undefined =
          samples.get(id);
        if (sample === undefined) return { shear: 0, scale: metric };
        x0 = sample.point[0];
        x1 = sample.point[1];
        x2 = sample.point[2];
      }
      const c: Readonly<AutoMovieVector2Tuple> = charts[k]!;
      cu += c[0];
      cv += c[1];
      m0 += x0;
      m1 += x1;
      m2 += x2;
    }
    cu /= n;
    cv /= n;
    m0 /= n;
    m1 /= n;
    m2 /= n;
    let suu: number = 0;
    let suv: number = 0;
    let svv: number = 0;
    let xu0: number = 0;
    let xu1: number = 0;
    let xu2: number = 0;
    let xv0: number = 0;
    let xv1: number = 0;
    let xv2: number = 0;
    for (let k: number = 0; k < n; ++k) {
      const c: Readonly<AutoMovieVector2Tuple> = charts[k]!;
      const du: number = c[0] - cu;
      const dv: number = c[1] - cv;
      suu += du * du;
      suv += du * dv;
      svv += dv * dv;
      const id: number = ids[k]!;
      let x0: number;
      let x1: number;
      let x2: number;
      if (id < base) {
        const off: number = 3 * id;
        x0 = meshPositions[off]!;
        x1 = meshPositions[off + 1]!;
        x2 = meshPositions[off + 2]!;
      } else {
        const pt: AutoMovieVector3Tuple = samples.get(id)!.point;
        x0 = pt[0];
        x1 = pt[1];
        x2 = pt[2];
      }
      xu0 += (x0 - m0) * du;
      xv0 += (x0 - m0) * dv;
      xu1 += (x1 - m1) * du;
      xv1 += (x1 - m1) * dv;
      xu2 += (x2 - m2) * du;
      xv2 += (x2 - m2) * dv;
    }
    const det: number = suu * svv - suv * suv;
    if (det <= 0) return { shear: 0, scale: metric };
    const su0: number = (xu0 * svv - xv0 * suv) / det;
    const su1: number = (xu1 * svv - xv1 * suv) / det;
    const su2: number = (xu2 * svv - xv2 * suv) / det;
    const sv0: number = (xv0 * suu - xu0 * suv) / det;
    const sv1: number = (xv1 * suu - xu1 * suv) / det;
    const sv2: number = (xv2 * suu - xu2 * suv) / det;
    const e: number = su0 ** 2 + su1 ** 2 + su2 ** 2;
    const f: number = su0 * sv0 + su1 * sv1 + su2 * sv2;
    const g: number = sv0 ** 2 + sv1 ** 2 + sv2 ** 2;
    const shear: number = f / e;
    const scale: number = Math.sqrt(g / e - shear * shear);
    return scale > 0 ? { shear, scale } : { shear: 0, scale: metric };
  }
  if (
    period !== undefined &&
    dv.some((gap: number): boolean => gap > period / 2)
  )
    return refuseGeometry("mesh", "periodic face grid exceeds the local half-period family");
  const columns: number =
    period === undefined ? phases.length - 1 : phases.length;
  const cells: boolean[][] = Array.from(
    { length: stations.length - 1 },
    (): boolean[] => new Array<boolean>(columns).fill(false),
  );
  const full: IAutoMovieSolidMeshPlan.ITriangle[] = [];
  const cuts: IGridSolidMeshCut[] = [];
  // Cell edges key their endpoints and wrap turn in one exact integer while
  // the vertex population squared stays safe (the `createMeshEdgeKey`
  // encoding, widened by the turn's two bits); larger populations keep the
  // delimited triple. Either key is injective, so the boundary toggles and
  // reads out in the same first-met order.
  const keyed: (a: number, b: number, turn: number) => number | string =
    4 *
      (base + stations.length * phases.length + 1) *
      (base + stations.length * phases.length + 1) <=
    Number.MAX_SAFE_INTEGER
      ? (a: number, b: number, turn: number): number =>
          (a * (base + stations.length * phases.length + 1) + b) * 4 + turn + 1
      : (a: number, b: number, turn: number): string => `${a}/${b}/${turn}`;
  const boundary: Map<number | string, IAutoMovieSolidMeshConstraints.ISegment> =
    new Map();

  // The barriers each station interval can meet, in their own order: a
  // barrier whose station range misses an interval touches none of its cells,
  // so each cell reads only its interval's few instead of the face's all.
  const crossing: number[][] = Array.from(
    { length: Math.max(0, stations.length - 1) },
    (): number[] => [],
  );
  for (const [index, edge] of barriers.entries()) {
    const a: Readonly<AutoMovieVector2Tuple> | undefined = chart.get(edge.a);
    const b: Readonly<AutoMovieVector2Tuple> | undefined = chart.get(edge.b);
    // A barrier without both chart points is offered to every interval, so
    // the cell test meets it exactly as before.
    const low: number =
      a === undefined || b === undefined ? -Infinity : Math.min(a[0], b[0]);
    const high: number =
      a === undefined || b === undefined ? Infinity : Math.max(a[0], b[0]);
    for (let i: number = 0; i + 1 < stations.length; i++)
      if (high >= stations[i]! && low <= stations[i + 1]!)
        crossing[i]!.push(index);
  }
  for (let i: number = 0; i + 1 < stations.length; i++)
    for (let j: number = 0; j < columns; j++) {
      const next: number = (j + 1) % phases.length;
      if (
        kept !== undefined && !(
          kept[i]![j]! &&
          kept[i + 1]![j]! &&
          kept[i + 1]![next]! &&
          kept[i]![next]!
        )
      )
        continue;
      const touched: boolean = gridSolidMeshTouches(
        chart,
        barriers,
        crossing[i]!,
        stations[i]!,
        stations[i + 1]!,
        phases[j]!,
        phases[j + 1] ?? phases[0]! + period!,
        period,
        trim.length,
      );
      if (touched) continue;
      cells[i]![j] = true;
      const a: number = at(i, j);
      const b: number = at(i + 1, j);
      const c: number = at(i + 1, next);
      const d: number = at(i, next);
      const wrap: number = next === 0 ? 1 : 0;

      // A full cell is cut from its first corner unless its other diagonal
      // bends the cell's two triangles against each other by well under half
      // as much (`BEND`). Cut always from its first corner, a cell sheared by
      // a chart whose phase lines wind round the part took the diagonal
      // across the skin's curve, and its two triangles stood at different
      // slopes in a check over the whole face. Cut by the sign of the
      // Delaunay test in the cell's own form, nearly square cells took either
      // diagonal by rounding, and where the choice changed a zigzag line ran
      // across the face.
      // A cell neither of whose splits is clearly flatter takes the diagonal its face's other such cells take, decided once for the face
      // below (`DIAGONAL`), so the rule reads the geometry alone and a chart and its mirror image cut mirror-image cells.
      const pa: AutoMovieVector3Tuple = points[i]![j]!;
      const pb: AutoMovieVector3Tuple = points[i + 1]![j]!;
      const pc: AutoMovieVector3Tuple = points[i + 1]![next]!;
      const pd: AutoMovieVector3Tuple = points[i]![next]!;
      const first: number = gridSolidMeshBend(pa, pb, pc, pd);
      const other: number = gridSolidMeshBend(pb, pc, pd, pa);
      cuts.push({
        a,
        b,
        c,
        d,
        j,
        wrap,
        choice:
          other < GRID_SOLID_MESH_BEND * first
            ? "other"
            : first < GRID_SOLID_MESH_BEND * other
              ? "first"
              : "tie",
        first: hypotBinary64(pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]),
        other: hypotBinary64(pd[0] - pb[0], pd[1] - pb[1], pd[2] - pb[2]),
      });
      const k0: number | string = a < b ? keyed(a, b, 0) : keyed(b, a, 0);
      if (boundary.has(k0)) boundary.delete(k0);
      else boundary.set(k0, { a, b, turn: 0 });
      const k1: number | string =
        b < c ? keyed(b, c, wrap) : keyed(c, b, -wrap);
      if (boundary.has(k1)) boundary.delete(k1);
      else boundary.set(k1, { a: b, b: c, turn: wrap });
      const k2: number | string = c < d ? keyed(c, d, 0) : keyed(d, c, 0);
      if (boundary.has(k2)) boundary.delete(k2);
      else boundary.set(k2, { a: c, b: d, turn: 0 });
      const k3: number | string =
        d < a ? keyed(d, a, -wrap) : keyed(a, d, wrap);
      if (boundary.has(k3)) boundary.delete(k3);
      else boundary.set(k3, { a: d, b: a, turn: -wrap });
    }

  // The face's undecided cells all take the diagonal family that is the shorter in sum over them (`DIAGONAL`). The sums are compared
  // relatively: on a face whose two families are equally long (a prism's or a cylinder's cells) they differ only by rounding, which
  // changes with the face's size, so an exact comparison cut the same face differently at two scales.
  const ties: IGridSolidMeshCut[] = cuts.filter(
    (cut: (typeof cuts)[number]): boolean => cut.choice === "tie",
  );
  const sums: IGridSolidMeshSums = {
    first: ties.reduce(
      (sum: number, cut: IGridSolidMeshCut): number =>
        sum + cut.first,
      0,
    ),
    other: ties.reduce(
      (sum: number, cut: IGridSolidMeshCut): number =>
        sum + cut.other,
      0,
    ),
  };
  const tie: "first" | "other" =
    sums.other < sums.first * (1 - GRID_SOLID_MESH_DIAGONAL_ROUNDING)
      ? "other"
      : "first";
  // A periodic face with a sharp fissure fold along its quarter-period
  // meridians (`n/4` and `3n/4`, where opposing lip or lid linings meet at
  // >90 degrees) mirrors undecided diagonal ties across quadrants so both
  // commissures receive balanced 2+2 / 1+1 incidence and bilateral normal
  // symmetry instead of opposite +Y / -Y normal tilts.
  let quadrantMirror: boolean = false;
  if (period !== undefined && columns % 4 === 0 && stations.length >= 2) {
    const q: number = columns / 4;
    const cellNormal = (i: number, col: number): AutoMovieVector3Tuple => {
      const next: number = (col + 1) % phases.length;
      const e1: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        points[i + 1]![col]!,
        points[i]![col]!,
      );
      const e2: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        points[i]![next]!,
        points[i]![col]!,
      );
      return AutoMovieGeometrySolidVector.cross(e1, e2);
    };
    let folded: boolean = false;
    for (let i: number = 0; i + 1 < stations.length; ++i) {
      if (
        !(
          cells[i]![q - 1] &&
          cells[i]![q] &&
          cells[i]![3 * q - 1] &&
          cells[i]![3 * q]
        )
      )
        continue;
      const rightDot: number = AutoMovieGeometrySolidVector.dot(
        cellNormal(i, q - 1),
        cellNormal(i, q),
      );
      const leftDot: number = AutoMovieGeometrySolidVector.dot(
        cellNormal(i, 3 * q - 1),
        cellNormal(i, 3 * q),
      );
      if (rightDot < 0 && leftDot < 0) {
        folded = true;
        break;
      }
    }
    quadrantMirror = folded;
  }
  const quarter: number = columns / 4;
  for (const cut of cuts) {
    const picked: "first" | "other" =
      cut.choice !== "tie"
        ? cut.choice
        : quadrantMirror
          ? (Math.floor(cut.j / quarter) & 1) === 1
            ? "first"
            : "other"
          : tie;
    if (picked === "other")
      full.push(
        { vertices: [cut.a, cut.b, cut.d], lifts: [0, 0, cut.wrap] },
        { vertices: [cut.b, cut.c, cut.d], lifts: [0, cut.wrap, cut.wrap] },
      );
    else
      full.push(
        { vertices: [cut.a, cut.b, cut.c], lifts: [0, 0, cut.wrap] },
        { vertices: [cut.a, cut.c, cut.d], lifts: [0, cut.wrap, cut.wrap] },
      );
  }
  const readers: ((u: number, v: number) => boolean)[] = loops.map(
    (loop: IAutoMovieSolidMesh.ILoop): ((u: number, v: number) => boolean) =>
      solidCyclePreparePolyline(loop, period),
  );
  function source(u: number, v: number): boolean {
    return (
      u >= stations[0]! &&
      u <= stations[stations.length - 1]! &&
      (period !== undefined ||
        (v >= phases[0]! && v <= phases[phases.length - 1]!)) &&
      readers.every((reader: (u: number, v: number) => boolean): boolean =>
        reader(u, v),
      )
    );
  }
  function residual(u: number, v: number): boolean {
    if (
      u < stations[0]! ||
      u > stations[stations.length - 1]! ||
      (period === undefined &&
        (v < phases[0]! || v > phases[phases.length - 1]!))
    )
      return false;
    const phase: number =
      period === undefined
        ? v
        : v - period * Math.floor((v - phases[0]!) / period);
    if (
      cells[locateSpan(stations, u)]![
        // A periodic grid closes with a cell after its last phase.
        locateSpan(
          phases,
          phase,
          period === undefined ? phases.length - 1 : phases.length,
        )
      ] === true
    )
      return false;
    return source(u, v);
  }
  const domain: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[], IAutoMovieGeometryError, null> =
    domainSolidMesh(chart, barriers, stations, phases, at, period);
  if (!domain.success) return domain;
  const interior: number[] = [];
  for (let i: number = 0; i < stations.length; i++) {
    let stationBarriers: IAutoMovieSolidMeshConstraints.ISegment[] | undefined;
    for (let j: number = 0; j < phases.length; j++) {
      if (
        reserved.has(i * phases.length + j) ||
        (kept !== undefined && !kept[i]![j]!) ||
        !residual(stations[i]!, phases[j]!)
      )
        continue;
      if (stationBarriers === undefined) {
        const bucket: number[] =
          crossing[i < crossing.length ? i : crossing.length - 1]!;
        stationBarriers = bucket.map(
          (index: number): IAutoMovieSolidMeshConstraints.ISegment =>
            barriers[index]!,
        );
      }
      const contact: IAutoMovieResult<boolean, IAutoMovieGeometryError, null> =
        AutoMovieGeometrySolidMeshConstraints.contains(
          chart,
          stationBarriers,
          [stations[i]!, phases[j]!],
          period,
        );
      if (!contact.success) return contact;
      if (!contact.value) interior.push(at(i, j));
    }
  }
  return {
    success: true,
    value: {
      base,
      chart,
      samples,
      trim,
      domain: domain.value,
      boundary: [...boundary.values()],
      full,
      interior,
      source,
      residual,
      metric,
      local,
    },
  };
}

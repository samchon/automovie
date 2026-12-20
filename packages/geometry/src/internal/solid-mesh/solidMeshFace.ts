import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometrySolidMeshOperations } from "../../operations/AutoMovieGeometrySolidMeshOperations";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieGridSolidMeshGrid,
  IAutoMovieOpenSolidMeshResult,
  IAutoMovieResult,
  IAutoMovieSolidMesh,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import type { ISolidGridReadings } from "../solid-chart-mesh/ISolidGridReadings";
import { gridSolidMesh } from "../solid-chart-mesh/gridSolidMesh";
import { openSolidMesh } from "../solid-chart-mesh/openSolidMesh";
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import type { ISolidMeshAppendCursor } from "./ISolidMeshAppendCursor";
import { solidMeshAppendIncidence } from "./solidMeshAppendIncidence";
import { solidMeshIncidence } from "./solidMeshIncidence";
import { solidMeshMembership } from "./solidMeshMembership";
import { solidMeshPlanTriangulate } from "./solidMeshPlanTriangulate";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidMeshWriteEmit = AutoMovieGeometrySolidMeshOperations.solidMeshWriteEmit;
const solidMeshWriteOwner = AutoMovieGeometrySolidMeshOperations.solidMeshWriteOwner;
const solidMeshWriteVertex = AutoMovieGeometrySolidMeshOperations.solidMeshWriteVertex;

export function solidMeshFace(
  mesh: IAutoMovieSolidMesh.IMesh,
  input: IAutoMovieSolidMesh.IFace,
  profiler?: IRealizationProfiler,
  sampled?: ISolidGridReadings,
  cursor?: ISolidMeshAppendCursor,
): IAutoMovieResult<IAutoMovieSolidMesh.IOpen[], IAutoMovieGeometryError | IAutoMovieSolidMeshPlan.IError, IAutoMovieSolidMesh.IOpen[] | null> {
  const faceName: string = input.surface.name;
  const path: string = `surfaces.${faceName}`;
  const grid: IAutoMovieResult<IAutoMovieGridSolidMeshGrid | null, IAutoMovieGeometryError, null> =
    profiler === undefined
      ? gridSolidMesh(mesh, input, sampled)
      : profiler.measure(
          "mesh.grid",
          faceName,
          "face",
          (): IAutoMovieResult<IAutoMovieGridSolidMeshGrid | null, IAutoMovieGeometryError, null> =>
            gridSolidMesh(mesh, input, sampled),
        );
  if (!grid.success) return grid;
  if (grid.value === null) return { success: true, value: [] };
  // Bound after the empty-face return, so the hoisted readers below see a
  // present grid.
  const prepared: IAutoMovieGridSolidMeshGrid = grid.value;
  const constraints: IAutoMovieSolidMeshConstraints.ISegment[] = [
    ...prepared.trim,
    ...prepared.domain,
    ...prepared.boundary,
  ];
  const active: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map();
  for (const edge of constraints) {
    active.set(edge.a, prepared.chart.get(edge.a)!);
    active.set(edge.b, prepared.chart.get(edge.b)!);
  }
  for (const id of prepared.interior) active.set(id, prepared.chart.get(id)!);
  const incidence = (): ReturnType<typeof solidMeshIncidence | typeof solidMeshAppendIncidence> =>
    cursor === undefined
      ? solidMeshIncidence(mesh)
      : solidMeshAppendIncidence(mesh.indices, cursor);
  const [{ occupied, directed }, largest]: ReturnType<typeof incidence> =
    profiler === undefined
      ? incidence()
      : profiler.measure("mesh.incidence", faceName, "face", incidence);

  if (profiler !== undefined)
    profiler.record.counters.meshPlanTriangulateCalls += 1;
  const planned: IAutoMovieSolidMeshPlan.IResult =
    solidMeshPlanTriangulate(
      active,
      constraints,
      (u: number, v: number): boolean => prepared.residual(u, v),
      input.surface.period,
      true,
      occupied,
      prepared.metric,
      prepared.local,
      profiler,
      faceName,
    );
  // A triangle that left the kept partition names the probe the predicate
  // refused, so the refusal reports the source membership there.
  if (!planned.success)
    return {
      ...planned,
      errors: planned.errors.map((
        error: IAutoMovieSolidMeshPlan.IError,
      ): IAutoMovieSolidMeshPlan.IError => {
        if (error.type !== "partition") return error;
        const membership: IAutoMovieSolidMesh.IMembership =
          solidMeshMembership(input, prepared.source, error.probe.u, error.probe.v);
        return { ...error, membership, reason: `${error.reason}; membership ${JSON.stringify(membership)}` };
      }),
    };
  const plan: IAutoMovieSolidMeshPlan.IPlan = planned.value;
  const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [
    ...prepared.full,
    ...plan.triangles,
  ];
  // Cover edges key their ordered endpoints in one exact integer while the
  // vertex population squared stays safe (the `createMeshEdgeKey` encoding);
  // larger populations keep the delimited pair. Either key is injective.
  const population: number = prepared.base + prepared.samples.size + 1;
  const pairKey: (a: number, b: number) => number | string =
    population * population <= Number.MAX_SAFE_INTEGER
      ? (a: number, b: number): number =>
          (a < b ? a : b) * population + (a < b ? b : a)
      : (a: number, b: number): string =>
          `${Math.min(a, b)}/${Math.max(a, b)}`;
  const projected: Map<number | string, number> = new Map();
  const period: number | undefined = input.surface.period;
  for (const triangle of triangles) {
    if (period !== undefined) {
      const phases: number[] = triangle.vertices.map(
        (id: number, k: number): number =>
          prepared.chart.get(id)![1] + triangle.lifts[k]! * period,
      );
      if (Math.max(...phases) - Math.min(...phases) >= period / 2)
        return refuseGeometry(
          "mesh",
          "indexed triangle has no unique sub-half-period cover",
          { path, value: triangle },
        );
    }
    for (let k: number = 0; k < 3; k++) {
      const next: number = (k + 1) % 3;
      const a: number = triangle.vertices[k]!;
      const b: number = triangle.vertices[next]!;
      const pair: number | string = pairKey(a, b);
      const turn: number =
        (triangle.lifts[next]! - triangle.lifts[k]!) * (a < b ? 1 : -1);
      const known: number | undefined = projected.get(pair);
      if (known !== undefined && known !== turn)
        return refuseGeometry(
          "mesh",
          "distinct cover edges project onto one straight global mesh edge",
          { path, value: { a, b, turn } },
        );
      projected.set(pair, turn);
    }
  }
  const opening: IAutoMovieResult<IAutoMovieOpenSolidMeshResult, IAutoMovieGeometryError, null> =
    profiler === undefined
      ? openSolidMesh(
          prepared.chart,
          triangles,
          plan.constraints,
          prepared.trim.length,
          prepared.domain.length,
          input.stations[0]!,
          input.stations[input.stations.length - 1]!,
          input.surface.period,
        )
      : profiler.measure(
          "mesh.open",
          faceName,
          "face",
          (): IAutoMovieResult<IAutoMovieOpenSolidMeshResult, IAutoMovieGeometryError, null> =>
            openSolidMesh(
              prepared.chart,
              triangles,
              plan.constraints,
              prepared.trim.length,
              prepared.domain.length,
              input.stations[0]!,
              input.stations[input.stations.length - 1]!,
              input.surface.period,
            ),
        );
  if (!opening.success) return opening;
  const opened: IAutoMovieOpenSolidMeshResult = opening.value;

  // Stage every mapping and tuple before the first mutation of public buffers.
  const ids: Map<number, number> = new Map();
  const added: number[] = [];
  /** Map a prepared vertex id to its final index, assigning new ones. */
  function resolve(id: number): number {
    if (id < prepared.base) return id;
    const previous: number | undefined = ids.get(id);
    if (previous !== undefined) return previous;
    const assigned: number = prepared.base + added.length;
    ids.set(id, assigned);
    added.push(id);
    return assigned;
  }
  const indices: AutoMovieVector3Tuple[] = triangles.map(
    (triangle: IAutoMovieSolidMeshPlan.ITriangle): AutoMovieVector3Tuple => [
      resolve(triangle.vertices[0]),
      resolve(triangle.vertices[1]),
      resolve(triangle.vertices[2]),
    ],
  );

  // Publish one index order independently of commuting ear removals. Only fresh
  // global index triples rotate; native covers, vertex insertion and geometry stay fixed.
  for (const triangle of indices) {
    const [a, b, c] = triangle;
    if (b < a && b < c) {
      triangle[0] = b;
      triangle[1] = c;
      triangle[2] = a;
    } else if (c < a && c < b) {
      triangle[0] = c;
      triangle[1] = a;
      triangle[2] = b;
    }
  }
  indices.sort(
    (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number =>
      a[0] - b[0] || a[1] - b[1] || a[2] - b[2],
  );
  const open: IAutoMovieSolidMesh.IOpen[] = opened.cycles.map(
    (cycle: IAutoMovieSolidMesh.IOpen): IAutoMovieSolidMesh.IOpen => ({
      ...cycle,
      vertices: cycle.vertices.map(resolve),
    }),
  );
  const positive: boolean =
    input.surface.orientation * (input.inverted === true ? -1 : 1) > 0;
  // The face's own edges key their ordered endpoints in one exact integer
  // while the vertex population squared stays safe (the `createMeshEdgeKey`
  // encoding); larger populations keep the delimited pair. Either key is
  // injective, and the ledger's own delimited probe is unchanged.
  const bound: number = mesh.positions.length / 3 + added.length;
  const edgeKey: (a: number, b: number) => number | string =
    bound * bound <= Number.MAX_SAFE_INTEGER
      ? (a: number, b: number): number => a * bound + b
      : (a: number, b: number): string => `${a}/${b}`;
  const own: Set<number | string> = new Set();
  for (const triangle of indices)
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = triangle[corner]!;
      const b: number = triangle[(corner + 1) % 3]!;
      const key: number | string = edgeKey(a, b);
      if (
        own.has(key) ||
        (a <= largest && b <= largest &&
          (directed.get(positive ? `${a}/${b}` : `${b}/${a}`) ?? 0) !== 0)
      )
        return refuseGeometry(
          "mesh",
          "published global edge already has this directed incidence",
          { path, value: { a, b } },
        );
      own.add(key);
    }
  for (const id of added)
    if (!prepared.samples.has(id))
      return refuseGeometry("mesh", "planned vertex has no prepared source point", { path, value: id });

  if (indices.length !== 0 || open.length !== 0) {
    const owner: number = solidMeshWriteOwner(mesh, input.surface);
    for (const id of added) {
      const sample: NonNullable<ReturnType<typeof prepared.samples.get>> =
        prepared.samples.get(id)!;
      solidMeshWriteVertex(
        mesh,
        sample.point,
        owner,
        sample.chart[0],
        sample.chart[1],
      );
    }
    solidMeshWriteEmit(
      mesh,
      indices,
      input.surface.orientation * (input.inverted === true ? -1 : 1),
      true,
    );
  }
  if (opened.partial)
    return {
      ...refuseGeometry(
        "mesh",
        "partial periodic endpoint boundary cannot be capped or bridged; admitted face remains partial",
        { path, value: open },
      ),
      value: open,
    };
  return { success: true, value: open };
}

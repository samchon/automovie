import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGridSolidMeshGrid } from "../../geometry/curve/IAutoMovieGridSolidMeshGrid";
import type { IAutoMovieOpenSolidMeshResult } from "../../geometry/solid/IAutoMovieOpenSolidMeshResult";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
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
  // All edges of a published face must have a unique projected turn.
  // Validate that projection while pairing the native incidences.
  const inspect = (): IAutoMovieResult<IAutoMovieOpenSolidMeshResult, IAutoMovieGeometryError, null> =>
    openSolidMesh(
      prepared.chart,
      triangles,
      plan.constraints,
      prepared.trim.length,
      prepared.domain.length,
      input.stations[0]!,
      input.stations[input.stations.length - 1]!,
      input.surface.period,
      path,
    );
  const opening: ReturnType<typeof inspect> = profiler === undefined
    ? inspect()
    : profiler.measure("mesh.open", faceName, "face", inspect);
  if (!opening.success) return opening;
  const opened: IAutoMovieOpenSolidMeshResult = opening.value;

  // Stage every mapping and tuple before the first mutation of public buffers.
  // Fresh samples occupy consecutive ids starting at base. Store ordinals
  // plus one so zero distinguishes an unreferenced sample.
  const ids: Uint32Array = new Uint32Array(prepared.samples.size);
  const added: number[] = [];
  function resolve(id: number): number {
    if (id < prepared.base) return id;
    const slot: number = id - prepared.base;
    const previous: number = ids[slot]!;
    if (previous) return prepared.base + (previous - 1);
    ids[slot] = added.push(id);
    return prepared.base + (added.length - 1);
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
  // Pairing ruled out repeated directions on this face and resolve is
  // injective. Only two previously published endpoints can hit the ledger.
  if (largest >= 0) for (const triangle of indices)
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = triangle[corner]!;
      const b: number = triangle[(corner + 1) % 3]!;
      if (a <= largest && b <= largest &&
        (directed.get(positive ? `${a}/${b}` : `${b}/${a}`) ?? 0) !== 0)
        return refuseGeometry(
          "mesh",
          "published global edge already has this directed incidence",
          { path, value: { a, b } },
        );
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

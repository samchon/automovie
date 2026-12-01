import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
  IAutoMovieSolidCycle,
  IAutoMovieResult,
  IAutoMovieGridSolidMeshGrid,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
  IAutoMovieOpenSolidMeshResult,
} from "@automovie/interface";

import { AutoMovieEngineSolidMeshTessellate } from "./AutoMovieEngineSolidMeshTessellate";
import { AutoMovieEngineSolidMeshWrite } from "./AutoMovieEngineSolidMeshWrite";
import { AutoMovieEngineSolidCycle } from "./AutoMovieEngineSolidCycle";
import { AutoMovieEngineSolidMeshPlan } from "./AutoMovieEngineSolidMeshPlan";
import { AutoMovieEngineConstruction } from "./AutoMovieEngineConstruction";

/** Indexed source surfaces with authoritative shared boundary identities. */
export namespace AutoMovieEngineSolidMesh {
  /** Allocate an empty, detached mutable mesh. */
  export function create(): IAutoMovieSolidMesh.IMesh {
    return {
      positions: [],
      indices: [],
      coordinates: [],
      owners: [],
      ledger: {
        seen: [],
        occupied: new Set(),
        pairs: new Map(),
        directed: new Map(),
      },
    };
  }

  /** Register an unchanged surface by its unique name. */
  export function owner(
    mesh: IAutoMovieSolidMesh.IMesh,
    surface: IAutoMovieSolidSurface,
  ): number {
    return AutoMovieEngineSolidMeshWrite.owner(mesh, surface);
  }

  /** Insert one published seam and return its exact indexed rails. */
  export function seam(
    mesh: IAutoMovieSolidMesh.IMesh,
    input: IAutoMovieSolidMesh.ISeam,
  ): IAutoMovieSolidMesh.IJoined {
    return AutoMovieEngineSolidMeshTessellate.seam(mesh, input);
  }

  /**
   * Append an admitted constrained source face and return its native domain
   * boundaries.
   */
  export function face(
    mesh: IAutoMovieSolidMesh.IMesh,
    input: IAutoMovieSolidMesh.IFace,
  ): IAutoMovieSolidMesh.IOpen[] {
    const grid: IAutoMovieResult<IAutoMovieGridSolidMeshGrid | null> =
      AutoMovieEngineConstruction.gridSolidMesh(mesh, input);
    if (!grid.success) return refuse(input, grid.reason);
    if (grid.value === null) return [];
    // Bound after the empty-face return, so the hoisted readers below see a
    // present grid.
    const prepared: IAutoMovieGridSolidMeshGrid = grid.value;
    const constraints: IAutoMovieSolidMeshConstraints.ISegment[] = [
      ...prepared.trim,
      ...prepared.domain,
      ...prepared.boundary,
    ];
    const active: Map<number, readonly [number, number]> = new Map();
    for (const edge of constraints) {
      active.set(edge.a, prepared.chart.get(edge.a)!);
      active.set(edge.b, prepared.chart.get(edge.b)!);
    }
    for (const id of prepared.interior) active.set(id, prepared.chart.get(id)!);
    const { occupied, directed }: IAutoMovieSolidMesh.ILedger = incidence(mesh);
    const fresh: Set<string> = new Set();

    const planned: IAutoMovieSolidMeshPlan.IResult =
      AutoMovieEngineSolidMeshPlan.triangulate(
        active,
        constraints,
        (u: number, v: number): boolean => prepared.residual(u, v),
        input.surface.period,
        true,
        occupied,
        prepared.metric,
        prepared.local,
      );
    // A triangle that left the kept partition names the probe the predicate
    // refused, so the refusal reports the source membership there.
    if (!planned.success)
      return refuse(
        input,
        planned.type === "partition"
          ? `${planned.reason}; membership ${membership(input, prepared.source, planned.probe[0], planned.probe[1])}`
          : planned.reason,
      );
    const plan: IAutoMovieSolidMeshPlan.IPlan = planned.value;
    const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [
      ...prepared.full,
      ...plan.triangles,
    ];
    const projected: Map<string, number> = new Map();
    const period: number | undefined = input.surface.period;
    for (const triangle of triangles) {
      if (period !== undefined) {
        const phases: number[] = triangle.vertices.map(
          (id: number, k: number): number =>
            prepared.chart.get(id)![1] + triangle.lifts[k]! * period,
        );
        if (Math.max(...phases) - Math.min(...phases) >= period / 2)
          return refuse(
            input,
            "indexed triangle has no unique sub-half-period cover",
          );
      }
      for (let k: number = 0; k < 3; k++) {
        const next: number = (k + 1) % 3;
        const a: number = triangle.vertices[k]!;
        const b: number = triangle.vertices[next]!;
        const pair: string = `${Math.min(a, b)}/${Math.max(a, b)}`;
        const turn: number =
          (triangle.lifts[next]! - triangle.lifts[k]!) * (a < b ? 1 : -1);
        const known: number | undefined = projected.get(pair);
        if (known !== undefined && known !== turn)
          return refuse(
            input,
            "distinct cover edges project onto one straight global mesh edge",
          );
        projected.set(pair, turn);
      }
    }
    const opening: IAutoMovieResult<IAutoMovieOpenSolidMeshResult> =
      AutoMovieEngineConstruction.openSolidMesh(
        prepared.chart,
        triangles,
        plan.constraints,
        prepared.trim.length,
        prepared.domain.length,
        input.stations[0]!,
        input.stations[input.stations.length - 1]!,
        input.surface.period,
      );
    if (!opening.success) return refuse(input, opening.reason);
    const opened: IAutoMovieOpenSolidMeshResult = opening.value;
    if (opened.partial) {
      if (input.onFailure === undefined)
        throw new Error(
          `${input.surface.name}: partial periodic endpoint boundary cannot be capped or bridged`,
        );
      input.onFailure(
        "partial periodic endpoint boundary cannot be capped or bridged; admitted face remains partial",
      );
    }

    // Stage every mapping and tuple before the first mutation of public buffers.
    const ids: Map<number, number> = new Map();
    const added: number[] = [];
    function resolve(id: number): number {
      if (id < prepared.base) return id;
      const previous: number | undefined = ids.get(id);
      if (previous !== undefined) return previous;
      const assigned: number = prepared.base + added.length;
      ids.set(id, assigned);
      added.push(id);
      return assigned;
    }
    const indices: [number, number, number][] = triangles.map(
      (triangle: IAutoMovieSolidMeshPlan.ITriangle): [number, number, number] => [
        resolve(triangle.vertices[0]),
        resolve(triangle.vertices[1]),
        resolve(triangle.vertices[2]),
      ],
    );

    // Publish one index order independently of commuting ear removals. Only fresh
    // global index triples rotate; native covers, vertex insertion and geometry stay fixed.
    for (const triangle of indices) {
      const [a, b, c]: [number, number, number] = triangle;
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
      (a: [number, number, number], b: [number, number, number]): number =>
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
    for (const triangle of indices)
      for (let corner: number = 0; corner < 3; corner++) {
        const a: number = triangle[corner]!;
        const b: number = triangle[(corner + 1) % 3]!;
        const key: string = positive ? `${a}/${b}` : `${b}/${a}`;
        if ((directed.get(key) ?? 0) !== 0 || fresh.has(key))
          return refuse(
            input,
            "published global edge already has this directed incidence",
          );
        fresh.add(key);
      }
    for (const id of added)
      if (!prepared.samples.has(id))
        return refuse(input, "planned vertex has no prepared source point");
    if (indices.length === 0 && open.length === 0) return [];

    const owner: number = AutoMovieEngineSolidMeshWrite.owner(
      mesh,
      input.surface,
    );
    for (const id of added) {
      const sample: NonNullable<ReturnType<typeof prepared.samples.get>> =
        prepared.samples.get(id)!;
      AutoMovieEngineSolidMeshWrite.vertex(
        mesh,
        sample.point,
        owner,
        sample.chart[0],
        sample.chart[1],
      );
    }
    AutoMovieEngineSolidMeshWrite.emit(
      mesh,
      indices,
      input.surface.orientation * (input.inverted === true ? -1 : 1),
      true,
    );
    return open;
  }

  /**
   * Append a caller-authored [edge,next,apex] fan from a returned positive
   * native boundary.
   */
  export function close(
    mesh: IAutoMovieSolidMesh.IMesh,
    triangles: readonly [number, number, number][],
    surface: IAutoMovieSolidSurface,
    inverted: boolean,
  ): void {
    AutoMovieEngineSolidMeshTessellate.close(mesh, triangles, surface, inverted);
  }

  /** Return the existing arclength zipper to an explicit event ring. */
  export function bridge(
    mesh: IAutoMovieSolidMesh.IMesh,
    ring: readonly number[],
    cycle: readonly number[],
    out: Readonly<AutoMovieVector3Tuple>,
  ): [number, number, number][] {
    return AutoMovieEngineSolidMeshTessellate.bridge(mesh, ring, cycle, out);
  }

  /** Replay a vertex using its own stored evaluating owner. */
  export function evaluate(
    mesh: IAutoMovieSolidMesh.IMesh,
    index: number,
  ): AutoMovieVector3Tuple {
    const c: number[] = mesh.coordinates.slice(3 * index, 3 * index + 3);
    return mesh.owners[c[0]!]!.point(c[1]!, c[2]!);
  }

  /** Append one admitted world-mm point and owner-chart triple. */
  export function vertex(
    mesh: IAutoMovieSolidMesh.IMesh,
    point: Readonly<AutoMovieVector3Tuple>,
    id: number,
    u: number,
    v: number,
  ): number {
    return AutoMovieEngineSolidMeshWrite.vertex(mesh, point, id, u, v);
  }
}

/*
 * The edge incidence of every triangle a mesh holds now.
 *
 * Each face needs the pairs and directed edges of all earlier faces. Reading
 * them from the whole index buffer for every face cost the triangle count once
 * per face in string keys, most of a body's realization once it had dozens of
 * faces. The mesh's ledger, built with the mesh, keeps what it read: it finds
 * the first index at which the buffer differs from its copy, takes back the
 * triangles it read from there on, since a checkpoint restore truncates the
 * buffer and later faces refill it, and reads the triangles the buffer now
 * holds from there. The comparison is one pass of numbers; only changed
 * triangles cost keys.
 */
function incidence(
  mesh: IAutoMovieSolidMesh.IMesh,
): IAutoMovieSolidMesh.ILedger {
  const ledger: IAutoMovieSolidMesh.ILedger = mesh.ledger ?? {
    seen: [],
    occupied: new Set(),
    pairs: new Map(),
    directed: new Map(),
  };
  const { seen, occupied, pairs, directed }: IAutoMovieSolidMesh.ILedger =
    ledger;
  const common: number = Math.min(seen.length, mesh.indices.length);
  let same: number = 0;
  while (same < common && seen[same] === mesh.indices[same]) ++same;
  same -= same % 3;
  for (let index: number = same; index < seen.length; index += 3)
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = seen[index + corner]!;
      const b: number = seen[index + ((corner + 1) % 3)]!;
      const pair: string = `${Math.min(a, b)}/${Math.max(a, b)}`;
      const held: number = pairs.get(pair)! - 1;
      if (held === 0) {
        pairs.delete(pair);
        occupied.delete(pair);
      } else pairs.set(pair, held);
      const key: string = `${a}/${b}`;
      const count: number = directed.get(key)! - 1;
      if (count === 0) directed.delete(key);
      else directed.set(key, count);
    }
  seen.length = same;
  for (let index: number = same; index < mesh.indices.length; index += 3)
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = mesh.indices[index + corner]!;
      const b: number = mesh.indices[index + ((corner + 1) % 3)]!;
      const pair: string = `${Math.min(a, b)}/${Math.max(a, b)}`;
      pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
      occupied.add(pair);
      const key: string = `${a}/${b}`;
      directed.set(key, (directed.get(key) ?? 0) + 1);
    }
  for (let index: number = same; index < mesh.indices.length; index++)
    seen.push(mesh.indices[index]!);
  return ledger;
}

/*
 * Explain a failed reading against the unchanged polyline source, without
 * another surface jet or altered admission.
 */
function membership(
  input: IAutoMovieSolidMesh.IFace,
  source: (u: number, v: number) => boolean,
  u: number,
  v: number,
): string {
  const loops: IMembershipLoop[] = input.loops.map(
    (
      loop: IAutoMovieSolidMesh.ILoop,
      index: number,
    ): {
      index: number;
      kind: IAutoMovieSolidMesh.ILoop["kind"];
      kept: boolean;
      centre: [number, number];
      foot: IAutoMovieSolidCycle.IFoot | null;
      edge: [number, number][];
    } => {
      const kept: boolean = AutoMovieEngineSolidCycle.kept(
        loop,
        u,
        v,
        input.surface.period,
      );
      const foot: IAutoMovieSolidCycle.IFoot | null = kept
        ? null
        : AutoMovieEngineSolidCycle.foot(loop, u, v, input.surface.period);
      return {
        index,
        kind: loop.kind,
        kept,
        centre: AutoMovieEngineSolidCycle.centre(loop),
        foot,
        edge:
          foot === null
            ? []
            : [
                loop.chart[foot.segment]!,
                loop.chart[(foot.segment + 1) % loop.chart.length]!,
              ],
      };
    },
  );
  return JSON.stringify({
    query: [u, v],
    source: source(u, v),
    residual: false,
    stationDomain: [
      input.stations[0],
      input.stations[input.stations.length - 1],
    ],
    phaseDomain: [input.phases[0], input.phases[input.phases.length - 1]],
    period: input.surface.period,
    loops,
  });
}

/*
 * Named planning refusal differs from arbitrary user/source callback
 * exceptions.
 */
function refuse(
  input: IAutoMovieSolidMesh.IFace,
  detail: string,
): IAutoMovieSolidMesh.IOpen[] {
  if (input.onFailure === undefined)
    throw new Error(`${input.surface.name}: ${detail}`);
  input.onFailure(detail);
  return [];
}

interface IMembershipLoop {
  index: number;
  kind: IAutoMovieSolidMesh.ILoop["kind"];
  kept: boolean;
  centre: [number, number];
  foot: IAutoMovieSolidCycle.IFoot | null;
  edge: [number, number][];
}

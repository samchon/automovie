import type {
  AutoMovieVector3Tuple,
  IAutoMovieCanonicalBoundaryPhase64,
  IAutoMovieMesh,
  IAutoMovieTessellateParametricAtlas64,
} from "@automovie/interface";

import { AutoMovieEngineCanonicalBoundary64 } from "../../AutoMovieEngineCanonicalBoundary64";
import { AutoMovieEngineCurveMath64 } from "../../AutoMovieEngineCurveMath64";

/*
 * Sample finite parametric charts with declared boundary incidence. Fields and
 * first partials use millimetres; output positions use metres. The four sides
 * are bottom/right/top/left, each in its increasing local coordinate. Exact
 * canonical phase requests are unioned across every incident restriction before
 * emission. Extra exterior samples enter the containing cell's parameter
 * polygon. Boundary owners supply positions; all conflicting incident charts
 * are omitted before emission, while distinct chart normal fans remain
 * separate. Callbacks and their input coefficients must remain immutable for
 * the call's lifetime. This fixed lattice has no field-to-triangle error or
 * G1/immersion certificate. A nonlinear restriction declares both parameterize
 * and localize. Their values are checked on the finite schedule, not certified
 * over the continuous domain. Original local addresses are retained for a
 * restriction's own requests, so an approximate numerical inverse cannot
 * replace an exact authored lattice point. A zero chart cross product may carry
 * an authored analytic normalLimit. Its use is counted separately and does not
 * remove the singular parameter sample or certify that the caller derived a
 * unique continuous surface normal.
 */
export function tessellateParametricAtlas64(
  props: IAutoMovieTessellateParametricAtlas64.IProps,
): IAutoMovieTessellateParametricAtlas64.IResult {
  if (
    !props.domain.trim() ||
    props.maxVertices <= 0 ||
    props.patches.length > 4096
  )
    throw new Error(
      "A bounded parametric atlas and topology domain are required",
    );
  type Patch = (typeof props.patches)[number];
  type Phase = IAutoMovieCanonicalBoundaryPhase64;
  type PhaseRequest = { phase: Phase; owners: Set<string> };
  type UV = [number, number];
  type BoundarySample = { key: string; point: AutoMovieVector3Tuple };
  const names: Set<string> = new Set();
  for (const patch of props.patches) {
    if (
      !patch.id.trim() ||
      names.has(patch.id) ||
      patch.edges.length !== 4 ||
      ![patch.stepsU, patch.stepsV].every(
        (n: number): boolean => n >= 1 && n <= 128,
      )
    )
      throw new Error(
        "Unique named charts need four edges and lattice counts in [1,128]",
      );
    names.add(patch.id);
    for (const edge of patch.edges)
      if (
        !edge.authority.trim() ||
        edge.start < 0 ||
        edge.start > 1 ||
        edge.end < 0 ||
        edge.end > 1 ||
        edge.start === edge.end ||
        (edge.parameterize === undefined) !== (edge.localize === undefined)
      )
        throw new Error(
          `${patch.id}: directed restrictions and paired parameter maps required`,
        );
  }
  const requests: Map<string, Map<string, PhaseRequest>> = new Map();
  const originalLocals: Map<
    Patch["edges"][number],
    Map<string, number>
  > = new Map();
  const rejected: Map<string, string[]> = new Map();
  for (const patch of props.patches) {
    try {
      const authored = patch.edges.map((edge, side) => {
        const steps: number = side % 2 === 0 ? patch.stepsU : patch.stepsV;
        if (edge.parameterize === undefined)
          return Array.from({ length: steps + 1 }, (_, index) => {
            const local: number = index / steps;
            return { local, phase: AutoMovieEngineCanonicalBoundary64.phase(edge.start, edge.end, local) };
          });
        const first: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, edge.start);
        const last: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, edge.end);
        const direction: number = edge.end > edge.start ? 1 : -1;
        const parameterize = edge.parameterize;
        let previous: Phase | undefined;
        return Array.from({ length: steps + 1 }, (_, index) => {
          const local: number = index / steps;
          const phase: Phase = parameterize.call(edge, local);
          const afterFirst: number = direction * AutoMovieEngineCanonicalBoundary64.compare(phase, first);
          const beforeLast: number = direction * AutoMovieEngineCanonicalBoundary64.compare(last, phase);
          if (
            afterFirst < 0 ||
            beforeLast < 0 ||
            (index === 0 && afterFirst !== 0) ||
            (index === steps && beforeLast !== 0) ||
            (previous !== undefined &&
              direction * AutoMovieEngineCanonicalBoundary64.compare(phase, previous) <= 0)
          )
            throw new Error(
              "Nonlinear boundary map violates its directed restriction",
            );
          previous = phase;
          return { local, phase };
        });
      });
      patch.edges.forEach((edge, side) => {
        const phases =
          requests.get(edge.authority) ?? new Map<string, PhaseRequest>();
        const locals = originalLocals.get(edge) ?? new Map<string, number>();
        for (const { local, phase } of authored[side]!) {
          locals.set(phase.key, local);
          const owners = phases.get(phase.key)?.owners ?? new Set<string>();
          owners.add(patch.id);
          phases.set(phase.key, { phase, owners });
        }
        originalLocals.set(edge, locals);
        requests.set(edge.authority, phases);
      });
    } catch (error) {
      rejected.set(patch.id, [
        error instanceof Error ? error.message : String(error),
      ]);
    }
  }
  const mesh: IAutoMovieMesh = {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
    skin: null,
    physicalVertices: { sources: [], vertices: [] },
  };
  const physical: Map<string, ITessellateParametricAtlas64PhysicalEntry> =
    new Map();
  const counts: ITessellateParametricAtlas64Counts = {
    patches: 0,
    omittedPatches: 0,
    vertices: 0,
    triangles: 0,
    singularNormals: 0,
    limitingNormals: 0,
    zeroAreaTriangles: 0,
  };
  const diagnostics: string[] = [
    "Parametric lattice: field approximation, G1 continuity, immersion and intersection freedom remain unqualified",
  ];
  const retainedPatches: string[] = [];
  const schedules: Map<string, Phase[]> = new Map(
    [...requests].map(
      ([id, values]: [string, Map<string, PhaseRequest>]): [
        string,
        Phase[],
      ] => [
        id,
        Array.from(values.values(), ({ phase }) => phase).sort(AutoMovieEngineCanonicalBoundary64.compare),
      ],
    ),
  );
  const canonical: Map<string, AutoMovieVector3Tuple> = new Map();
  const conflicts: Set<string> = new Set();
  const incidents: Map<string, Set<string>> = new Map();

  interface IPlansEntryItemItem {
    t: number;
    phase: Phase;
    sample: BoundarySample;
  }
  const plans: Map<string, IPlansEntryItemItem[][]> = new Map();
  for (const patch of props.patches) {
    if (rejected.has(patch.id)) continue;
    try {
      interface ISideItem {
        t: number;
        phase: Phase;
        sample: BoundarySample;
      }
      const sides: ISideItem[][] = patch.edges.map(
        (
          edge: Patch["edges"][number],
          sideIndex: number,
        ): { t: number; phase: Phase; sample: BoundarySample }[] => {
          const low: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, Math.min(edge.start, edge.end)),
            high: Phase = AutoMovieEngineCanonicalBoundary64.phase(0, 1, Math.max(edge.start, edge.end));
          const phases: Phase[] = schedules
            .get(edge.authority)!
            .filter(
              (q: Phase): boolean =>
                AutoMovieEngineCanonicalBoundary64.compare(q, low) >= 0 && AutoMovieEngineCanonicalBoundary64.compare(q, high) <= 0,
            );
          if (edge.start > edge.end) phases.reverse();

          interface IPlanItem {
            t: number;
            phase: Phase;
            sample: BoundarySample;
          }
          const plan: IPlanItem[] = phases.map(
            (
              phase: Phase,
            ): { t: number; phase: Phase; sample: BoundarySample } => {
              const { key, point }: BoundarySample = edge.sample(phase);
              if (!key.trim())
                throw new Error("A named canonical point is required");
              const sample: BoundarySample = { key, point: AutoMovieEngineCurveMath64.clone(point) };
              const own: number | undefined = originalLocals
                .get(edge)!
                .get(phase.key);
              const t: number =
                own ??
                (edge.localize === undefined
                  ? AutoMovieEngineCanonicalBoundary64.local(edge.start, edge.end, phase)
                  : edge.localize(phase));
              if (t < 0 || t > 1)
                throw new Error(
                  "Boundary inverse leaves its local restriction",
                );
              return { t, phase, sample };
            },
          );
          for (let index: number = 1; index < plan.length; ++index) {
            const previous: (typeof plan)[number] = plan[index - 1]!,
              current: (typeof plan)[number] = plan[index]!;
            if (current.t <= previous.t)
              throw new Error(
                `Boundary inverse does not preserve the scheduled direction: ${JSON.stringify({ authority: edge.authority, side: sideIndex, start: edge.start, end: edge.end, previous: { phase: previous.phase, local: previous.t, authored: originalLocals.get(edge)!.has(previous.phase.key) }, current: { phase: current.phase, local: current.t, authored: originalLocals.get(edge)!.has(current.phase.key) } })}`,
              );
          }
          return plan;
        },
      );
      plans.set(patch.id, sides);
    } catch (error) {
      rejected.set(patch.id, [
        error instanceof Error ? error.message : String(error),
      ]);
    }
  }
  for (const patch of props.patches) {
    const sides = plans.get(patch.id);
    if (sides === undefined) continue;
    if (rejected.size !== 0)
      for (let i: number = 0; i < sides.length; i++) {
        const byKey = requests.get(patch.edges[i]!.authority)!;
        sides[i] = sides[i]!.filter(({ phase }) => {
          for (const owner of byKey.get(phase.key)!.owners)
            if (!rejected.has(owner)) return true;
          return false;
        });
      }
    for (const side of sides)
      for (const { sample } of side) {
        const previous: AutoMovieVector3Tuple | undefined = canonical.get(
          sample.key,
        );
        if (previous === undefined) canonical.set(sample.key, sample.point);
        else if (previous.some((value, axis) => value !== sample.point[axis]))
          conflicts.add(sample.key);
        const owners: Set<string> = incidents.get(sample.key) ?? new Set();
        owners.add(patch.id);
        incidents.set(sample.key, owners);
      }
  }
  for (const key of conflicts)
    for (const id of incidents.get(key) ?? []) {
      const messages: string[] = rejected.get(id) ?? [];
      messages.push(`Inconsistent canonical point ${key}`);
      rejected.set(id, messages);
    }
  for (const patch of props.patches) {
    const rejection: string[] | undefined = rejected.get(patch.id);
    if (rejection !== undefined) {
      ++counts.omittedPatches;
      diagnostics.push(`${patch.id}: ${rejection.join("; ")}`);
      continue;
    }
    const checkpoint = { ...counts };
    const physicalStart: number = mesh.physicalVertices!.sources.length;
    const addedPhysical: string[] = [];
    try {
      interface ITessellateParametricAtlas64SideItem {
        t: number;
        phase: Phase;
        sample: BoundarySample;
      }
      const sides: ITessellateParametricAtlas64SideItem[][] = plans.get(
        patch.id,
      )!;
      const local: Map<string, number> = new Map();
      const polygon: UV[][] = [];
      for (let y: number = 0; y < patch.stepsV; ++y)
        for (let x: number = 0; x < patch.stepsU; ++x) {
          const u0: number = x / patch.stepsU,
            u1: number = (x + 1) / patch.stepsU;
          const v0: number = y / patch.stepsV,
            v1: number = (y + 1) / patch.stepsV;
          const vertices: UV[] = [[u0, v0]];
          if (y === 0)
            vertices.push(
              ...sides[0]!
                .filter((q: { t: number }): boolean => q.t > u0 && q.t < u1)
                .map((q: { t: number }): UV => [q.t, v0]),
            );
          vertices.push([u1, v0]);
          if (x + 1 === patch.stepsU)
            vertices.push(
              ...sides[1]!
                .filter((q: { t: number }): boolean => q.t > v0 && q.t < v1)
                .map((q: { t: number }): UV => [u1, q.t]),
            );
          vertices.push([u1, v1]);
          if (y + 1 === patch.stepsV)
            vertices.push(
              ...sides[2]!
                .filter((q: { t: number }): boolean => q.t > u0 && q.t < u1)
                .slice()
                .reverse()
                .map((q: { t: number }): UV => [q.t, v1]),
            );
          vertices.push([u0, v1]);
          if (x === 0)
            vertices.push(
              ...sides[3]!
                .filter((q: { t: number }): boolean => q.t > v0 && q.t < v1)
                .slice()
                .reverse()
                .map((q: { t: number }): UV => [u0, q.t]),
            );
          polygon.push(vertices);
        }
      // Each side's schedule repeats its own steps + 1 lattice samples; only
      // the samples beyond them, such as a finer neighbour's seam points, add
      // vertices.
      const estimate: number =
        (patch.stepsU + 1) * (patch.stepsV + 1) +
        polygon.filter((p: UV[]): boolean => p.length > 4).length +
        sides.reduce(
          (sum: number, side: unknown[], index: number): number =>
            sum +
            side.length -
            ((index % 2 === 0 ? patch.stepsU : patch.stepsV) + 1),
          0,
        );
      if (counts.vertices + estimate > props.maxVertices)
        throw new Error("Render vertex budget would be exceeded");
      const triangles: number[] = [];
      for (const p of polygon) {
        const ids: number[] = p.map(([u, v]: UV): number => vertex(u, v));
        if (p.length === 4)
          triangles.push(ids[0]!, ids[1]!, ids[2]!, ids[0]!, ids[2]!, ids[3]!);
        else {
          const centre: UV = p.reduce(
            (sum: UV, uv: UV): UV => [
              sum[0] + uv[0] / p.length,
              sum[1] + uv[1] / p.length,
            ],
            [0, 0],
          );
          const id: number = vertex(...centre);
          for (let i: number = 0; i < ids.length; ++i)
            triangles.push(id, ids[i]!, ids[(i + 1) % ids.length]!);
        }
      }
      const firstTriangle: number = counts.triangles;
      for (let index: number = 0; index < triangles.length; index += 3) {
        const ids: number[] = triangles.slice(index, index + 3);
        const p: AutoMovieVector3Tuple[] = ids.map(
          (id: number): AutoMovieVector3Tuple =>
            mesh.positions.slice(3 * id, 3 * id + 3) as AutoMovieVector3Tuple,
        );
        const a: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(p[1]!, p[0]!),
          b: AutoMovieVector3Tuple = AutoMovieEngineCurveMath64.sub(p[2]!, p[0]!);
        const scaleA: number = Math.max(...a.map(Math.abs)),
          scaleB: number = Math.max(...b.map(Math.abs));
        const aa: AutoMovieVector3Tuple =
          scaleA === 0
            ? [0, 0, 0]
            : (a.map(
                (value: number): number => value / scaleA,
              ) as AutoMovieVector3Tuple);
        const bb: AutoMovieVector3Tuple =
          scaleB === 0
            ? [0, 0, 0]
            : (b.map(
                (value: number): number => value / scaleB,
              ) as AutoMovieVector3Tuple);
        const area: number = Math.hypot(
          aa[1] * bb[2] - aa[2] * bb[1],
          aa[2] * bb[0] - aa[0] * bb[2],
          aa[0] * bb[1] - aa[1] * bb[0],
        );
        if (area === 0) ++counts.zeroAreaTriangles;
        else {
          mesh.indices!.push(...ids);
          ++counts.triangles;
        }
      }
      if (counts.triangles > firstTriangle) {
        ++counts.patches;
        retainedPatches.push(patch.id);
      } else {
        ++counts.omittedPatches;
        diagnostics.push(`${patch.id}: no nonzero-area triangle survived`);
      }

      /*
       * Canonical owners determine position; the actual chart determines its
       * normal.
       */
      function vertex(u: number, v: number): number {
        const localKey: string = `${u}:${v}`;
        const previous: number | undefined = local.get(localKey);
        if (previous !== undefined) return previous;
        const jet: ReturnType<Patch["evaluate"]> = patch.evaluate(u, v);
        let point: AutoMovieVector3Tuple = jet.point;
        let key: string = `${patch.id}:interior:${localKey}`;
        const side: number =
          v === 0 ? 0 : u === 1 ? 1 : v === 1 ? 2 : u === 0 ? 3 : -1;
        if (side >= 0) {
          const t: number = side % 2 === 0 ? u : v;

          interface IRequest {
            t: number;
            phase: Phase;
            sample: BoundarySample;
          }
          const request: IRequest | undefined = sides[side]!.find(
            (q: { t: number }): boolean => q.t === t,
          );
          if (request === undefined)
            throw new Error("Missing declared boundary phase");
          const sample: BoundarySample = request.sample;
          key = sample.key;
          point = sample.point;
        }
        const held: ITessellateParametricAtlas64Held | undefined =
          physical.get(key);
        if (
          held !== undefined &&
          held.point.some((q: number, k: number): boolean => q !== point[k])
        )
          throw new Error(`Inconsistent canonical point ${key}`);
        const source: ITessellateParametricAtlas64Source = held ?? {
          id: physical.size,
          point: AutoMovieEngineCurveMath64.clone(point),
        };
        if (held === undefined) {
          addedPhysical.push(key);
          physical.set(key, source);
          mesh.physicalVertices!.sources.push({
            domain: props.domain,
            id: source.id,
          });
        }
        const scaleU: number = Math.max(...jet.du.map(Math.abs)),
          scaleV: number = Math.max(...jet.dv.map(Math.abs));
        const du: AutoMovieVector3Tuple =
          scaleU === 0
            ? [0, 0, 0]
            : (jet.du.map(
                (value: number): number => value / scaleU,
              ) as AutoMovieVector3Tuple);
        const dv: AutoMovieVector3Tuple =
          scaleV === 0
            ? [0, 0, 0]
            : (jet.dv.map(
                (value: number): number => value / scaleV,
              ) as AutoMovieVector3Tuple);
        const normal: AutoMovieVector3Tuple = [
          du[1] * dv[2] - du[2] * dv[1],
          du[2] * dv[0] - du[0] * dv[2],
          du[0] * dv[1] - du[1] * dv[0],
        ];
        let length: number = Math.hypot(...normal);
        if (length === 0) ++counts.singularNormals;
        if (length === 0 && jet.normalLimit !== undefined) {
          const scale: number = Math.max(...jet.normalLimit.map(Math.abs));
          if (scale > 0) {
            for (let axis: number = 0; axis < 3; ++axis)
              normal[axis] = jet.normalLimit[axis]! / scale;
            length = Math.hypot(...normal);
            ++counts.limitingNormals;
          }
        }
        const id: number = counts.vertices++;
        mesh.positions.push(...AutoMovieEngineCurveMath64.scale(source.point, 0.001));
        mesh.normals!.push(
          ...(length > 0 ? AutoMovieEngineCurveMath64.scale(normal, 1 / length) : [0, 0, 0]),
        );
        mesh.uvs!.push(u, v);
        mesh.physicalVertices!.vertices.push(source.id);
        local.set(localKey, id);
        return id;
      }
    } catch (error) {
      for (const key of addedPhysical) physical.delete(key);
      mesh.positions.length = checkpoint.vertices * 3;
      mesh.normals!.length = checkpoint.vertices * 3;
      mesh.uvs!.length = checkpoint.vertices * 2;
      mesh.indices!.length = checkpoint.triangles * 3;
      mesh.physicalVertices!.vertices.length = checkpoint.vertices;
      mesh.physicalVertices!.sources.length = physicalStart;
      Object.assign(counts, checkpoint);
      ++counts.omittedPatches;
      diagnostics.push(
        `${patch.id}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  if (counts.singularNormals)
    diagnostics.push(
      `Singular chart cross products: ${counts.singularNormals}; authored analytic limits used: ${counts.limitingNormals}; unresolved: ${counts.singularNormals - counts.limitingNormals}`,
    );
  if (counts.zeroAreaTriangles)
    diagnostics.push(
      `Omitted exact zero-area triangles: ${counts.zeroAreaTriangles}`,
    );
  return { mesh, diagnostics, counts, retainedPatches };
}

interface ITessellateParametricAtlas64PhysicalEntry {
  id: number;
  point: AutoMovieVector3Tuple;
}

interface ITessellateParametricAtlas64Counts {
  patches: number;
  omittedPatches: number;
  vertices: number;
  triangles: number;
  singularNormals: number;
  limitingNormals: number;
  zeroAreaTriangles: number;
}

interface ITessellateParametricAtlas64Held {
  id: number;
  point: AutoMovieVector3Tuple;
}

interface ITessellateParametricAtlas64Source {
  id: number;
  point: AutoMovieVector3Tuple;
}

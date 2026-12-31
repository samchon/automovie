import {
  type AutoMovieVector3Tuple,
  type IAutoMovieCanonicalBoundaryPhase64,
  type IAutoMovieMesh,
  type IAutoMovieTessellateParametricAtlas64,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { upperSum } from "../../shape-separation/upperSum";
import { hasTriangleArea } from "../../triangle-geometry/hasTriangleArea";
import { compare } from "../engineCanonicalBoundary64/compare";
import { local } from "../engineCanonicalBoundary64/local";
import { phase } from "../engineCanonicalBoundary64/phase";
import { clone } from "../engineCurveMath64/clone";
import { boundAtlasVertex64 } from "./boundAtlasVertex64";
import type { IAtlasIdentifiedPoint } from "./IAtlasIdentifiedPoint";
import type { IAtlasSteps64 } from "./IAtlasSteps64";
import type { ITessellateParametricAtlas64Counts } from "./ITessellateParametricAtlas64Counts";
import { prepareAtlasChart64 } from "./prepareAtlasChart64";
import { settleAtlasSteps64 } from "./settleAtlasSteps64";
import { subnormalPatchNormal64 } from "./subnormalPatchNormal64";

/** Binary search the first index in sorted `phases` with `compare(phases[i], target) >= 0`. */
function lowerBoundPhase(
  phases: readonly IAutoMovieCanonicalBoundaryPhase64[],
  target: IAutoMovieCanonicalBoundaryPhase64,
): number {
  let lo: number = 0;
  let hi: number = phases.length;
  while (lo < hi) {
    const mid: number = lo + ((hi - lo) >>> 1);
    if (compare(phases[mid]!, target) < 0) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Tessellate a parametric atlas with shared boundary samples.
 *
 * Each chart states its lattice counts, or the deviation from which they follow.
 */
export function tessellateParametricAtlas64(
  props: IAutoMovieTessellateParametricAtlas64.IProps,
): IAutoMovieTessellateParametricAtlas64.IResult {
  if (
    !props.domain.trim() ||
    !Number.isSafeInteger(props.maxVertices) ||
    props.maxVertices <= 0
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
    const bounds: IAutoMovieTessellateParametricAtlas64.IBounds | undefined = patch.bounds;
    if (bounds !== undefined &&
      (bounds.uu < 0 || bounds.uv < 0 || bounds.vv < 0 || bounds.pointErrorMm < 0))
      throw new Error(`${patch.id}: expected nonnegative chart bounds`);
    if (
      !patch.id.trim() ||
      names.has(patch.id) ||
      patch.edges.length !== 4 ||
      ![patch.stepsU, patch.stepsV].every((n): boolean =>
        typeof n === "number" ? Number.isSafeInteger(n) && n >= 1 : n.deviationMm > 0,
      )
    )
      throw new Error(
        "Unique named charts need four edges and lattice counts of at least 1 or a positive deviation",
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
  const lattices: Map<string, IAtlasSteps64> = new Map();
  /** Each chart with the points that settling its lattice has read, until it is emitted. */
  const charts: Map<string, Patch["evaluate"]> = new Map();
  for (const patch of props.patches) {
    // Each chart owns its render vertices even on shared edges. Refinement
    // can only add vertices, so an impossible chart contributes no seam phases.
    const u: number = typeof patch.stepsU === "number" ? patch.stepsU : 1;
    const v: number = typeof patch.stepsV === "number" ? patch.stepsV : 1;
    if ((u + 1) * (v + 1) > props.maxVertices) {
      rejected.set(patch.id, ["Render vertex budget would be exceeded"]);
      continue;
    }
    try {
      const chart: Patch["evaluate"] = prepareAtlasChart64(patch);
      charts.set(patch.id, chart);
      const lattice: IAtlasSteps64 = settleAtlasSteps64(
        patch,
        props.maxVertices,
        chart,
      );
      lattices.set(patch.id, lattice);
      const authored = patch.edges.map((edge, side) => {
        const steps: number = side % 2 === 0 ? lattice.u : lattice.v;
        if (edge.parameterize === undefined)
          return Array.from({ length: steps + 1 }, (_, index) => {
            const local: number = index / steps;
            return { local, phase: phase(edge.start, edge.end, local) };
          });
        const first: Phase = phase(0, 1, edge.start);
        const last: Phase = phase(0, 1, edge.end);
        const direction: number = edge.end > edge.start ? 1 : -1;
        const parameterize = edge.parameterize;
        let previous: Phase | undefined;
        return Array.from({ length: steps + 1 }, (_, index) => {
          const local: number = index / steps;
          const phase: Phase = parameterize.call(edge, local);
          const afterFirst: number = direction * compare(phase, first);
          const beforeLast: number = direction * compare(last, phase);
          if (
            afterFirst < 0 ||
            beforeLast < 0 ||
            (index === 0 && afterFirst !== 0) ||
            (index === steps && beforeLast !== 0) ||
            (previous !== undefined &&
              direction * compare(phase, previous) <= 0)
          )
            throw new Error(
              "Nonlinear boundary map violates its directed restriction",
            );
          previous = phase;
          return { local, phase };
        });
      });
      patch.edges.forEach((edge, side) => {
        let phases = requests.get(edge.authority);
        if (phases === undefined) {
          phases = new Map<string, PhaseRequest>();
          requests.set(edge.authority, phases);
        }
        let locals = originalLocals.get(edge);
        if (locals === undefined) {
          locals = new Map<string, number>();
          originalLocals.set(edge, locals);
        }
        for (const { local, phase } of authored[side]!) {
          locals.set(phase.key, local);
          const existing = phases.get(phase.key);
          if (existing === undefined) {
            phases.set(phase.key, { phase, owners: new Set([patch.id]) });
          } else {
            existing.owners.add(patch.id);
          }
        }
      });
    } catch (error) {
      rejected.set(patch.id, [
        error instanceof Error ? error.message : String(error),
      ]);
    }
  }
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const mesh: IAutoMovieMesh = {
    positions,
    normals,
    uvs,
    indices,
    skin: null,
    physicalVertices: { sources: [], vertices: [] },
  };
  const physical: Map<string, IAtlasIdentifiedPoint> = new Map();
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
    props.patches.every((patch) => patch.bounds === undefined)
      ? "Parametric lattice: field approximation, G1 continuity, immersion and intersection freedom remain unqualified"
      : "Parametric lattice: G1 continuity, immersion and intersection freedom remain unqualified",
  ];
  const accuracy: IAutoMovieTessellateParametricAtlas64.IAccuracy[] = [];
  const retainedPatches: string[] = [];
  const schedules: Map<string, Phase[]> = new Map();
  for (const [id, values] of requests) {
    schedules.set(
      id,
      Array.from(values.values(), ({ phase }) => phase).sort(
        compare,
      ),
    );
  }
  const canonical: Map<string, AutoMovieVector3Tuple> = new Map();
  const conflicts: Set<string> = new Set();
  const incidents: Map<string, Set<string>> = new Map();

  interface IPlansEntryItem {
    t: number;
    phase: Phase;
    sample: BoundarySample;
  }
  const plans: Map<string, IPlansEntryItem[][]> = new Map();
  for (const patch of props.patches) {
    if (rejected.has(patch.id)) continue;
    try {
      const sides: IPlansEntryItem[][] = patch.edges.map(
        (edge: Patch["edges"][number], sideIndex: number): IPlansEntryItem[] => {
          const low: Phase = phase(
              0,
              1,
              Math.min(edge.start, edge.end),
            ),
            high: Phase = phase(
              0,
              1,
              Math.max(edge.start, edge.end),
            );
          const schedule: Phase[] = schedules.get(edge.authority)!;
          const startIdx: number = lowerBoundPhase(schedule, low);
          const phases: Phase[] = [];
          for (let k: number = startIdx; k < schedule.length; ++k) {
            const q: Phase = schedule[k]!;
            if (compare(q, high) > 0) break;
            phases.push(q);
          }
          if (edge.start > edge.end) phases.reverse();

          const ownLocals = originalLocals.get(edge)!;
          const plan: IPlansEntryItem[] = new Array(phases.length);
          for (let pi: number = 0; pi < phases.length; ++pi) {
            const phase: Phase = phases[pi]!;
            const { key, point }: BoundarySample = edge.sample(phase);
            if (!key.trim())
              throw new Error("A named canonical point is required");
            const sample: BoundarySample = { key, point: clone(point) };
            const own: number | undefined = ownLocals.get(phase.key);
            const t: number =
              own ??
              (edge.localize === undefined
                ? local(edge.start, edge.end, phase)
                : edge.localize(phase));
            if (t < 0 || t > 1)
              throw new Error(
                "Boundary inverse leaves its local restriction",
              );
            const item: IPlansEntryItem = { t, phase, sample };
            if (pi > 0) {
              const previous: IPlansEntryItem = plan[pi - 1]!;
              if (item.t <= previous.t)
                throw new Error(
                  `Boundary inverse does not preserve the scheduled direction: ${JSON.stringify({ authority: edge.authority, side: sideIndex, start: edge.start, end: edge.end, previous: { phase: previous.phase, local: previous.t, authored: ownLocals.has(previous.phase.key) }, current: { phase: item.phase, local: item.t, authored: ownLocals.has(item.phase.key) } })}`,
                );
            }
            plan[pi] = item;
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
        else if (
          previous[0] !== sample.point[0] ||
          previous[1] !== sample.point[1] ||
          previous[2] !== sample.point[2]
        )
          conflicts.add(sample.key);
        let owners: Set<string> | undefined = incidents.get(sample.key);
        if (owners === undefined) {
          owners = new Set();
          incidents.set(sample.key, owners);
        }
        owners.add(patch.id);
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
    const chart: Patch["evaluate"] = charts.get(patch.id)!;
    charts.delete(patch.id);
    if (rejection !== undefined) {
      ++counts.omittedPatches;
      diagnostics.push(`${patch.id}: ${rejection.join("; ")}`);
      continue;
    }
    const checkpoint = { ...counts };
    const physicalStart: number = mesh.physicalVertices!.sources.length;
    const addedPhysical: string[] = [];
    try {
      const {
        u: stepsU,
        v: stepsV,
        deviationMm,
        kept,
        interpolationMm,
        targetMm,
      }: IAtlasSteps64 = lattices.get(patch.id)!;
      let displacement: number = 0;
      if (deviationMm !== null)
        diagnostics.push(
          `${patch.id}: ${stepsU} by ${stepsV} intervals read a deviation of ${deviationMm} mm from the chart at their chords and cell twists${kept ? "" : ", more than permitted, since the render vertex budget ends the division"}`,
        );
      const sides: IPlansEntryItem[][] = plans.get(patch.id)!;
      // O(1) boundary lookup by local parameter `t` per side instead of linear .find().
      const sideByT: Map<number, BoundarySample>[] = [
        new Map(),
        new Map(),
        new Map(),
        new Map(),
      ];
      for (let s: number = 0; s < 4; ++s) {
        const list = sides[s]!;
        const map = sideByT[s]!;
        for (let k: number = 0; k < list.length; ++k)
          map.set(list[k]!.t, list[k]!.sample);
      }
      const side0 = sides[0]!;
      const side1 = sides[1]!;
      const side2 = sides[2]!;
      const side3 = sides[3]!;
      // Advance monotonic cursors along sorted boundary schedules in O(steps + S) total.
      let c0: number = 0;
      let c1: number = 0;
      let c2: number = 0;
      let c3: number = 0;
      const local: Map<string, number> = new Map();
      const polygon: UV[][] = new Array(stepsU * stepsV);
      let polyIdx: number = 0;
      let extraFanCentres: number = 0;
      for (let y: number = 0; y < stepsV; ++y) {
        const v0: number = y / stepsV;
        const v1: number = (y + 1) / stepsV;
        const atBottom: boolean = y === 0;
        const atTop: boolean = y + 1 === stepsV;
        // Pre-slice side1 and side3 ranges for this row `y` once.
        let r1Start: number = c1;
        while (r1Start < side1.length && side1[r1Start]!.t <= v0) ++r1Start;
        let r1End: number = r1Start;
        while (r1End < side1.length && side1[r1End]!.t < v1) ++r1End;
        c1 = r1End;
        let r3Start: number = c3;
        while (r3Start < side3.length && side3[r3Start]!.t <= v0) ++r3Start;
        let r3End: number = r3Start;
        while (r3End < side3.length && side3[r3End]!.t < v1) ++r3End;
        c3 = r3End;

        for (let x: number = 0; x < stepsU; ++x) {
          const u0: number = x / stepsU;
          const u1: number = (x + 1) / stepsU;
          const vertices: UV[] = [[u0, v0]];
          if (atBottom) {
            while (c0 < side0.length && side0[c0]!.t <= u0) ++c0;
            while (c0 < side0.length && side0[c0]!.t < u1) {
              vertices.push([side0[c0]!.t, v0]);
              ++c0;
            }
          }
          vertices.push([u1, v0]);
          if (x + 1 === stepsU) {
            for (let k: number = r1Start; k < r1End; ++k)
              vertices.push([u1, side1[k]!.t]);
          }
          vertices.push([u1, v1]);
          if (atTop) {
            while (c2 < side2.length && side2[c2]!.t <= u0) ++c2;
            const s2Start: number = c2;
            while (c2 < side2.length && side2[c2]!.t < u1) ++c2;
            for (let k: number = c2 - 1; k >= s2Start; --k)
              vertices.push([side2[k]!.t, v1]);
          }
          vertices.push([u0, v1]);
          if (x === 0) {
            for (let k: number = r3End - 1; k >= r3Start; --k)
              vertices.push([u0, side3[k]!.t]);
          }
          if (vertices.length > 4) ++extraFanCentres;
          polygon[polyIdx++] = vertices;
        }
      }
      // Each side's schedule repeats its own steps + 1 lattice samples; only
      // the samples beyond them, such as a finer neighbour's seam points, add
      // vertices.
      const estimate: number =
        (stepsU + 1) * (stepsV + 1) +
        extraFanCentres +
        (side0.length - (stepsU + 1)) +
        (side1.length - (stepsV + 1)) +
        (side2.length - (stepsU + 1)) +
        (side3.length - (stepsV + 1));
      if (counts.vertices + estimate > props.maxVertices)
        throw new Error("Render vertex budget would be exceeded");
      const triangles: number[] = [];
      for (let pi: number = 0; pi < polygon.length; ++pi) {
        const p: UV[] = polygon[pi]!;
        const plen: number = p.length;
        if (plen === 4) {
          const i0: number = vertex(p[0]![0], p[0]![1]);
          const i1: number = vertex(p[1]![0], p[1]![1]);
          const i2: number = vertex(p[2]![0], p[2]![1]);
          const i3: number = vertex(p[3]![0], p[3]![1]);
          triangles.push(i0, i1, i2, i0, i2, i3);
        } else {
          const ids: number[] = new Array<number>(plen);
          let cu: number = 0;
          let cv: number = 0;
          for (let k: number = 0; k < plen; ++k) {
            const uv = p[k]!;
            ids[k] = vertex(uv[0], uv[1]);
            cu += uv[0] / plen;
            cv += uv[1] / plen;
          }
          const id: number = vertex(cu, cv);
          for (let k: number = 0; k < plen; ++k)
            triangles.push(id, ids[k]!, ids[k + 1 === plen ? 0 : k + 1]!);
        }
      }
      const firstTriangle: number = counts.triangles;
      for (let index: number = 0; index < triangles.length; index += 3) {
        const i0: number = triangles[index]!;
        const i1: number = triangles[index + 1]!;
        const i2: number = triangles[index + 2]!;
        if (hasTriangleArea(positions, 3 * i0, 3 * i1, 3 * i2)) {
          indices.push(i0, i1, i2);
          ++counts.triangles;
        } else ++counts.zeroAreaTriangles;
      }
      if (counts.triangles > firstTriangle) {
        const covered: boolean = counts.zeroAreaTriangles === checkpoint.zeroAreaTriangles;
        const error: number = covered && interpolationMm !== undefined
          ? upperSum(interpolationMm, upperSum(patch.bounds!.pointErrorMm, displacement))
          : Infinity;
        const errorBoundMm: number | null = error < Infinity ? error : null;
        const type: IAutoMovieTessellateParametricAtlas64.IAccuracy["type"] =
          interpolationMm === undefined ? "sampled"
            : errorBoundMm === null ? "undecided"
              : targetMm === null ? "bounded"
                : errorBoundMm <= targetMm! ? "proven" : "undecided";
        accuracy.push({ id: patch.id, type, errorBoundMm });
        if (type === "undecided")
          diagnostics.push(`${patch.id}: field approximation ${type}, ${errorBoundMm === null
            ? covered ? "no finite field bound" : "incomplete face coverage"
            : `bound ${errorBoundMm} mm exceeds target ${targetMm} mm`}`);
        ++counts.patches;
        retainedPatches.push(patch.id);
      } else {
        ++counts.omittedPatches;
        diagnostics.push(`${patch.id}: no nonzero-area triangle survived`);
      }

      /**
       * Add a vertex at chart point (u, v), returning its index.
       *
       * Canonical owners set its position; the actual chart its normal.
       */
      function vertex(u: number, v: number): number {
        const localKey: string = `${u}:${v}`;
        const previous: number | undefined = local.get(localKey);
        if (previous !== undefined) return previous;
        const jet: ReturnType<Patch["evaluate"]> = chart(u, v);
        let point: AutoMovieVector3Tuple = jet.point;
        let key: string = `${patch.id}:interior:${localKey}`;
        const side: number =
          v === 0 ? 0 : u === 1 ? 1 : v === 1 ? 2 : u === 0 ? 3 : -1;
        if (side >= 0) {
          const t: number = side % 2 === 0 ? u : v;
          const sample: BoundarySample | undefined = sideByT[side]!.get(t);
          if (sample === undefined)
            throw new Error("Missing declared boundary phase");
          key = sample.key;
          point = sample.point;
        }
        const held: IAtlasIdentifiedPoint | undefined = physical.get(key);
        if (
          held !== undefined &&
          (held.point[0] !== point[0] ||
            held.point[1] !== point[1] ||
            held.point[2] !== point[2])
        )
          throw new Error(`Inconsistent canonical point ${key}`);
        const source: IAtlasIdentifiedPoint = held ?? {
          id: physical.size,
          point: clone(point),
        };
        if (held === undefined) {
          addedPhysical.push(key);
          physical.set(key, source);
          mesh.physicalVertices!.sources.push({
            domain: props.domain,
            id: source.id,
          });
        }
        const rawDu = jet.du;
        const rawDv = jet.dv;
        const du0: number = rawDu[0];
        const du1: number = rawDu[1];
        const du2: number = rawDu[2];
        const dv0: number = rawDv[0];
        const dv1: number = rawDv[1];
        const dv2: number = rawDv[2];
        const scaleU: number = Math.max(
          Math.abs(du0),
          Math.abs(du1),
          Math.abs(du2),
        );
        const scaleV: number = Math.max(
          Math.abs(dv0),
          Math.abs(dv1),
          Math.abs(dv2),
        );
        const dux: number = scaleU === 0 ? 0 : du0 / scaleU;
        const duy: number = scaleU === 0 ? 0 : du1 / scaleU;
        const duz: number = scaleU === 0 ? 0 : du2 / scaleU;
        const dvx: number = scaleV === 0 ? 0 : dv0 / scaleV;
        const dvy: number = scaleV === 0 ? 0 : dv1 / scaleV;
        const dvz: number = scaleV === 0 ? 0 : dv2 / scaleV;
        let nx: number = duy * dvz - duz * dvy;
        let ny: number = duz * dvx - dux * dvz;
        let nz: number = dux * dvy - duy * dvx;
        let length: number = hypotBinary64(nx, ny, nz);
        if (length === 0) ++counts.singularNormals;
        if (length === 0 && jet.normalLimit !== undefined) {
          const lim = jet.normalLimit;
          const lx: number = lim[0];
          const ly: number = lim[1];
          const lz: number = lim[2];
          const scale: number = Math.max(Math.abs(lx), Math.abs(ly), Math.abs(lz));
          if (scale > 0) {
            nx = lx / scale;
            ny = ly / scale;
            nz = lz / scale;
            length = hypotBinary64(nx, ny, nz);
            ++counts.limitingNormals;
          }
        }
        const id: number = counts.vertices++;
        positions.push(
          source.point[0] * 0.001,
          source.point[1] * 0.001,
          source.point[2] * 0.001,
        );
        if (interpolationMm !== undefined)
          displacement = Math.max(displacement, boundAtlasVertex64(jet.point, positions, 3 * id));
        if (length > 0) {
          const scaled: AutoMovieVector3Tuple | null =
            subnormalPatchNormal64(length, nx, ny, nz);
          if (scaled !== null) normals.push(scaled[0], scaled[1], scaled[2]);
          else {
            const invLen: number = 1 / length;
            normals.push(nx * invLen, ny * invLen, nz * invLen);
          }
        } else {
          normals.push(0, 0, 0);
        }
        uvs.push(u, v);
        mesh.physicalVertices!.vertices.push(source.id);
        local.set(localKey, id);
        return id;
      }
    } catch (error) {
      for (const key of addedPhysical) physical.delete(key);
      positions.length = checkpoint.vertices * 3;
      normals.length = checkpoint.vertices * 3;
      uvs.length = checkpoint.vertices * 2;
      indices.length = checkpoint.triangles * 3;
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
  return { mesh, diagnostics, counts, retainedPatches, accuracy };
}

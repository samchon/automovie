import {
  type AutoMovieBernsteinPolynomial64,
  type AutoMovieVector3Tuple,
  type IAutoMovieLocalHermiteField64,
  type IAutoMovieLocalHermiteStream64,
  type IAutoMoviePlanLocalHermite64,
} from "@automovie/interface";

import { AutoMovieEngineBernsteinAlgebra64 } from "../../../geometry/AutoMovieEngineBernsteinAlgebra64";
import { AutoMovieEngineBernsteinGrid64 } from "../../../geometry/AutoMovieEngineBernsteinGrid64";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { addLineStation } from "../addLineStation";
import { clone as clone64 } from "../engineCurveMath64/clone";
import { scale as scale64 } from "../engineCurveMath64/scale";
import { sub as sub64 } from "../engineCurveMath64/sub";
import type { LocalHermite64Counts } from "./LocalHermite64Counts";
import type { LocalHermite64FaceRange } from "./LocalHermite64FaceRange";
import type { LocalHermite64Leaf } from "./LocalHermite64Leaf";
import type { LocalHermite64Plan } from "./LocalHermite64Plan";
import type { LocalHermite64Vertex } from "./LocalHermite64Vertex";
import { planLocalHermite64 } from "./planLocalHermite64";
import { triangulateParameterCell64 } from "./triangulateParameterCell64";

/** Stream a local Hermite field's tessellation in chunks, then its summary. */
export function* tessellateLocalHermite64(
  input: IAutoMovieLocalHermiteStream64.IInput,
): Generator<
  IAutoMovieLocalHermiteStream64.IChunk,
  IAutoMovieLocalHermiteStream64.ISummary,
  void
> {
  const prepared: IAutoMoviePlanLocalHermite64.IResult =
    planLocalHermite64(input);
  const field: IAutoMovieLocalHermiteField64.IPrepared = prepared.field;
  const plan: (interval: number) => LocalHermite64Plan = prepared.plan;
  function norm(p: AutoMovieVector3Tuple): number {
    return Math.hypot(...p);
  }
  function edgeParameters(p: LocalHermite64Plan, end: boolean): number[] {
    return p.leaves
      .filter((c: LocalHermite64Leaf): boolean => (end ? c.t1 === 1 : c.t0 === 0))
      .flatMap((c: LocalHermite64Leaf): number[] => [c.u0, c.u1]);
  }
  function zeros(): LocalHermite64Counts {
    return {
      cells: 0,
      vertices: 0,
      triangles: 0,
      omittedZeroAreaTriangles: 0,
      unresolvedVertexNormals: 0,
      maxErrorBoundMm: 0,
    };
  }
  let current: LocalHermite64Plan = plan(0),
    incoming: Map<number, LocalHermite64Vertex> = new Map(),
    nextIndex: number = input.vertexOffset ?? 0;
  const summary: IAutoMovieLocalHermiteStream64.ISummary = {
    intervals: input.paths.length - 1,
    omittedIntervals: 0,
    vertices: 0,
    triangles: 0,
    diagnostics: [],
  };
  for (let j: number = 0; j < summary.intervals; j++) {
    const next: LocalHermite64Plan = plan(j + 1);
    const endParameters: number[] = [
      ...new Set([
        ...edgeParameters(current, true),
        ...edgeParameters(next, false),
      ]),
    ].sort((a: number, b: number): number => a - b);
    const outgoing: Map<number, LocalHermite64Vertex> = new Map();
    function fresh(): IAutoMovieLocalHermiteStream64.IChunk {
      return {
        interval: j,
        vertexStart: nextIndex,
        positions: [],
        normals: [],
        physicalVertexIds: [],
        indices: [],
        construction: [],
        diagnostics: [],
        counts: zeros(),
        faceRanges: [],
      };
    }
    let chunk: IAutoMovieLocalHermiteStream64.IChunk = fresh();
    function qualify(): void {
      chunk.diagnostics.push(
        input.stationInterpolation === "ruled"
          ? "Ruled intervals have station C0 only. Shared station normals use the right incident secant, with the last station left-sided; normal display does not establish C1, immersion, injectivity or source fidelity."
          : "Analytic normals use right-sided path derivatives at knots; C1, immersion, injectivity and source-surface fidelity require separate qualification.",
      );
      if (chunk.counts.unresolvedVertexNormals)
        chunk.diagnostics.push(
          `Unresolved analytic vertex normals: ${chunk.counts.unresolvedVertexNormals}`,
        );
      if (chunk.counts.omittedZeroAreaTriangles)
        chunk.diagnostics.push(
          `Omitted zero-area triangles: ${chunk.counts.omittedZeroAreaTriangles}`,
        );
    }
    if (current.reason) {
      const reason: string = `interval.${j}: ${current.reason}`;
      chunk.diagnostics.push(reason);
      summary.diagnostics.push(reason);
      summary.omittedIntervals++;
      yield chunk;
      incoming = outgoing;
      current = next;
      continue;
    }
    try {
      const horizontal: Map<number, Set<number>> = new Map(),
        vertical: Map<number, Set<number>> = new Map();
      for (const cell of current.leaves)
        for (const u of [cell.u0, cell.u1])
          for (const t of [cell.t0, cell.t1]) {
            addLineStation(horizontal, t, u);
            addLineStation(vertical, u, t);
          }
      for (const u of incoming.keys()) addLineStation(horizontal, 0, u);
      for (const u of endParameters) addLineStation(horizontal, 1, u);
      const hs: Map<number, number[]> = new Map(
        [...horizontal].map(
          ([k, v]: [number, Set<number>]): [number, number[]] => [
            k,
            [...v].sort((a: number, b: number): number => a - b),
          ],
        ),
      );
      const vs: Map<number, number[]> = new Map(
        [...vertical].map(
          ([k, v]: [number, Set<number>]): [number, number[]] => [
            k,
            [...v].sort((a: number, b: number): number => a - b),
          ],
        ),
      );
      function between(xs: number[], a: number, b: number): number[] {
        let lo: number = 0,
          hi: number = xs.length;
        while (lo < hi) {
          const m: number = (lo + hi) >>> 1;
          if (xs[m]! < a) lo = m + 1;
          else hi = m;
        }
        const out: number[] = [];
        for (let k: number = lo; k < xs.length && xs[k]! <= b; k++)
          out.push(xs[k]!);
        return out;
      }
      const vertices: Map<string, LocalHermite64Vertex> = new Map();
      function jet(u: number, t: number): IAutoMovieLocalHermiteField64.IJet {
        if (t === 0 || t === 1) return field.station(j + t, u);
        let lo: number = 0,
          hi: number = current.cells.length - 1;
        while (lo < hi) {
          const m: number = Math.floor((lo + hi + 1) / 2);
          if (current.cells[m]!.u0 <= u) lo = m;
          else hi = m - 1;
        }
        const cell: IAutoMovieLocalHermiteField64.ICell = current.cells[lo]!,
          x: number = (u - cell.u0) / (cell.u1 - cell.u0);
        const poly: AutoMovieBernsteinPolynomial64 =
          AutoMovieEngineBernsteinGrid64.gridValue(cell.grid, t);
        return {
          position: AutoMovieEngineBernsteinAlgebra64.value(poly, x),
          pathPartial: AutoMovieEngineBernsteinAlgebra64.value(
            AutoMovieEngineBernsteinAlgebra64.tangent(
              poly,
              1 / (cell.u1 - cell.u0),
            ),
            x,
          ),
          stationPartial: AutoMovieEngineBernsteinAlgebra64.value(
            AutoMovieEngineBernsteinGrid64.gridValue(
              AutoMovieEngineBernsteinGrid64.gridTangent(
                cell.grid,
                1 / (input.stations[j + 1]! - input.stations[j]!),
              ),
              t,
            ),
            x,
          ),
        };
      }
      function vertex(u: number, t: number): LocalHermite64Vertex {
        const key: string = `${u}:${t}`;
        const existing: LocalHermite64Vertex | undefined =
          vertices.get(key) ??
          (t === 0 ? incoming.get(u) : t === 1 ? outgoing.get(u) : undefined);
        if (existing) return existing;
        const value: IAutoMovieLocalHermiteField64.IJet = jet(u, t),
          n: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
            value.pathPartial,
            value.stationPartial,
          ),
          length: number = norm(n);
        const regular: boolean = length > 0;
        const result: LocalHermite64Vertex = {
          index: nextIndex++,
          position: scale64(value.position, 0.001),
          normal: regular
            ? scale64(n, 1 / length)
            : [0, 0, 0],
          identity:
            t === 0 || t === 1
              ? `${input.topologyDomain}:station:${j + t}:u:${u}`
              : `${input.topologyDomain}:interval:${j}:u:${u}:t:${t}`,
        };
        vertices.set(key, result);
        if (t === 1) outgoing.set(u, result);
        chunk.positions.push(...result.position);
        chunk.normals.push(...result.normal);
        chunk.physicalVertexIds.push(result.identity);
        chunk.counts.vertices++;
        summary.vertices++;
        if (!regular) chunk.counts.unresolvedVertexNormals++;
        return result;
      }
      for (const cell of current.leaves) {
        let counted: boolean = false;
        const boundary: [number, number][] = [
          ...between(hs.get(cell.t0)!, cell.u0, cell.u1).map(
            (u: number): [number, number] => [u, cell.t0],
          ),
          ...between(vs.get(cell.u1)!, cell.t0, cell.t1)
            .slice(1)
            .map((t: number): [number, number] => [cell.u1, t]),
          ...between(hs.get(cell.t1)!, cell.u0, cell.u1)
            .reverse()
            .slice(1)
            .map((u: number): [number, number] => [u, cell.t1]),
          ...between(vs.get(cell.u0)!, cell.t0, cell.t1)
            .reverse()
            .slice(1, -1)
            .map((t: number): [number, number] => [cell.u0, t]),
        ];
        for (const samples of triangulateParameterCell64(
          boundary,
          (sample: [number, number]): [number, number] => sample,
        )) {
          if (chunk.counts.vertices + 3 > input.maxVerticesPerChunk) {
            qualify();
            yield chunk;
            chunk = fresh();
          }
          const a: LocalHermite64Vertex = vertex(...samples[0]),
            b: LocalHermite64Vertex = vertex(...samples[1]),
            c: LocalHermite64Vertex = vertex(...samples[2]);
          let range: LocalHermite64FaceRange | undefined = chunk.faceRanges.at(
            -1,
          );
          if (
            !range ||
            range.patch !== cell.patch ||
            range.u0 !== cell.u0 ||
            range.u1 !== cell.u1 ||
            range.t0 !== cell.t0 ||
            range.t1 !== cell.t1
          ) {
            range = {
              patch: cell.patch,
              u0: cell.u0,
              u1: cell.u1,
              t0: cell.t0,
              t1: cell.t1,
              triangleStart: chunk.indices.length / 3,
              triangleCount: 0,
              omittedZeroAreaTriangles: 0,
            };
            chunk.faceRanges.push(range);
            if (!counted) {
              chunk.counts.cells++;
              counted = true;
            }
            chunk.counts.maxErrorBoundMm = Math.max(
              chunk.counts.maxErrorBoundMm,
              cell.error,
            );
          }
          const area: number = norm(
            AutoMovieEngineSolidVector.cross(
              sub64(b.position, a.position),
              sub64(c.position, a.position),
            ),
          );
          if (area === 0) {
            range.omittedZeroAreaTriangles++;
            chunk.counts.omittedZeroAreaTriangles++;
          } else {
            chunk.indices.push(a.index, b.index, c.index);
            range.triangleCount++;
            chunk.counts.triangles++;
            summary.triangles++;
          }
        }
      }
      const lines: [number, Map<number, LocalHermite64Vertex>][] =
        incoming.size === 0
          ? [
              [
                j,
                new Map(
                  [...vertices]
                    .filter(([key]: [string, LocalHermite64Vertex]): boolean =>
                      key.endsWith(":0"),
                    )
                    .map(
                      ([key, value]: [string, LocalHermite64Vertex]): [
                        number,
                        LocalHermite64Vertex,
                      ] => [Number(key.slice(0, -2)), value],
                    ),
                ),
              ],
              [j + 1, outgoing],
            ]
          : [[j + 1, outgoing]];
      for (const [station, edge] of lines)
        chunk.construction.push({
          id: input.paths[station]!.name,
          closed: false,
          points: [...edge]
            .sort(
              (
                [a]: [number, LocalHermite64Vertex],
                [b]: [number, LocalHermite64Vertex],
              ): number => a - b,
            )
            .map(
              ([, v]: [number, LocalHermite64Vertex]): AutoMovieVector3Tuple =>
                clone64(v.position),
            ),
        });
      qualify();
      yield chunk;
    } catch (error) {
      const message: string =
        error instanceof Error ? error.message : "unresolved emission";
      const reason: string = `interval.${j}: ${message.startsWith("resource-unprocessed:") ? message : `arithmetic-unprocessed: ${message}`}`;
      chunk.diagnostics.push(reason);
      summary.diagnostics.push(reason);
      summary.omittedIntervals++;
      qualify();
      yield chunk;
    }
    incoming = outgoing;
    current = next;
  }
  return summary;
}

import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlas64,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinAlgebra64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinAlgebra64";
import { AutoMovieGeometryBernsteinGrid64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinGrid64";
import type { IAutoMovieBicubicAtlasPlan64 } from "../../../geometry/surface/IAutoMovieBicubicAtlasPlan64";
import type {
  IAutoMovieBicubicAtlasRegistry64,
} from "../../../geometry/surface/IAutoMovieBicubicAtlasRegistry64";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { searchSorted } from "../../sorted-search/searchSorted";
import { addLineStation } from "../addLineStation";
import { local as canonicalLocal64 } from "../engineCanonicalBoundary64/local";
import { phase as canonicalPhase64 } from "../engineCanonicalBoundary64/phase";
import { atlasSampleSide } from "../engineCurve/atlasSampleSide";
import { bicubicAtlasVertex64 } from "../engineCurve/bicubicAtlasVertex64";
import { triangulateParameterCell64 } from "../engineCurve/triangulateParameterCell64";
import { scale as scale64 } from "../engineCurveMath64/scale";
import type { IEmitCursor } from "./IEmitCursor";
import type { IEmitJetResult } from "./IEmitJetResult";

/** Emit a planned, registered bicubic atlas in chunks, then its summary. */
export function* emit(
  input: IAutoMovieBicubicAtlasTessellation64.IInput,
  prepared: IAutoMovieBicubicAtlasPlan64.IResult,
  registered: IAutoMovieBicubicAtlasRegistry64.IResult,
): Generator<
  IAutoMovieBicubicAtlasTessellation64.IChunk,
  IAutoMovieBicubicAtlasTessellation64.ISummary,
  void
> {
  const {
    plans,
    boundary,
    fanVertices,
    norm,
    cross,
  }: IAutoMovieBicubicAtlasPlan64.IResult = prepared;
  const { root }: typeof boundary = boundary;
  const {
    lastUses,
    patchEdges,
    occurrences,
    excessiveIncidence,
    summary,
    unprocessed,
    comparePhase,
  }: IAutoMovieBicubicAtlasRegistry64.IResult = registered;

  const cursor: IEmitCursor = { nextIndex: input.vertexOffset ?? 0 };
  for (let p: number = 0; p < plans.length; p++) {
    const plan: IAutoMovieBicubicAtlas64.IPlan = plans[p]!,
      patch: IAutoMovieBicubicAtlas64.IPatch = input.patches[p]!;
    const grid: AutoMovieBernsteinGrid64 = plan.grid;
    const isBicubic: boolean =
      grid.length === 4 &&
      grid[0]!.length === 4 &&
      grid[1]!.length === 4 &&
      grid[2]!.length === 4 &&
      grid[3]!.length === 4;
    // Read each patch's control grid once per patch instead of re-reading and
    // re-differentiating gridTangent(grid) on every emitted vertex.
    const flatGrid: Float64Array | undefined = isBicubic
      ? new Float64Array(48)
      : undefined;
    const cachedGridTangent: AutoMovieBernsteinGrid64 | undefined = isBicubic
      ? undefined
      : AutoMovieGeometryBernsteinGrid64.gridTangent(grid);
    if (flatGrid !== undefined) {
      for (let r: number = 0; r < 4; ++r) {
        const row = grid[r]!;
        for (let c: number = 0; c < 4; ++c) {
          const pt = row[c]!;
          const o: number = (r * 4 + c) * 3;
          flatGrid[o] = pt[0];
          flatGrid[o + 1] = pt[1];
          flatGrid[o + 2] = pt[2];
        }
      }
    }
    const patchJet = (_patchIndex: number, u: number, v: number): IEmitJetResult => {
      if (flatGrid !== undefined) {
        const sv: number = 1 - v;
        const sv2: number = sv * sv;
        const v2: number = v * v;
        const bv0: number = v === 0 ? 1 : v === 1 ? 0 : sv2 * sv;
        const bv1: number = v === 0 || v === 1 ? 0 : 3 * sv2 * v;
        const bv2: number = v === 0 || v === 1 ? 0 : 3 * sv * v2;
        const bv3: number = v === 1 ? 1 : v === 0 ? 0 : v2 * v;
        const dv0: number = 3 * sv2;
        const dv1: number = 6 * sv * v;
        const dv2: number = 3 * v2;

        const su: number = 1 - u;
        const su2: number = su * su;
        const u2: number = u * u;
        const bu0: number = u === 0 ? 1 : u === 1 ? 0 : su2 * su;
        const bu1: number = u === 0 || u === 1 ? 0 : 3 * su2 * u;
        const bu2: number = u === 0 || u === 1 ? 0 : 3 * su * u2;
        const bu3: number = u === 1 ? 1 : u === 0 ? 0 : u2 * u;
        const du0: number = 3 * su2;
        const du1: number = 6 * su * u;
        const du2: number = 3 * u2;

        let px: number = 0;
        let py: number = 0;
        let pz: number = 0;
        let dux: number = 0;
        let duy: number = 0;
        let duz: number = 0;
        let dvx: number = 0;
        let dvy: number = 0;
        let dvz: number = 0;
        let prevX: number = 0;
        let prevY: number = 0;
        let prevZ: number = 0;

        for (let c: number = 0; c < 4; ++c) {
          const o0: number = c * 3;
          const o1: number = 12 + o0;
          const o2: number = 24 + o0;
          const o3: number = 36 + o0;
          const cx: number =
            bv0 * flatGrid[o0]! +
            bv1 * flatGrid[o1]! +
            bv2 * flatGrid[o2]! +
            bv3 * flatGrid[o3]!;
          const cy: number =
            bv0 * flatGrid[o0 + 1]! +
            bv1 * flatGrid[o1 + 1]! +
            bv2 * flatGrid[o2 + 1]! +
            bv3 * flatGrid[o3 + 1]!;
          const cz: number =
            bv0 * flatGrid[o0 + 2]! +
            bv1 * flatGrid[o1 + 2]! +
            bv2 * flatGrid[o2 + 2]! +
            bv3 * flatGrid[o3 + 2]!;
          const dvcx: number =
            dv0 * (flatGrid[o1]! - flatGrid[o0]!) +
            dv1 * (flatGrid[o2]! - flatGrid[o1]!) +
            dv2 * (flatGrid[o3]! - flatGrid[o2]!);
          const dvcy: number =
            dv0 * (flatGrid[o1 + 1]! - flatGrid[o0 + 1]!) +
            dv1 * (flatGrid[o2 + 1]! - flatGrid[o1 + 1]!) +
            dv2 * (flatGrid[o3 + 1]! - flatGrid[o2 + 1]!);
          const dvcz: number =
            dv0 * (flatGrid[o1 + 2]! - flatGrid[o0 + 2]!) +
            dv1 * (flatGrid[o2 + 2]! - flatGrid[o1 + 2]!) +
            dv2 * (flatGrid[o3 + 2]! - flatGrid[o2 + 2]!);

          const bu: number = c === 0 ? bu0 : c === 1 ? bu1 : c === 2 ? bu2 : bu3;
          px += bu * cx;
          py += bu * cy;
          pz += bu * cz;
          dvx += bu * dvcx;
          dvy += bu * dvcy;
          dvz += bu * dvcz;
          if (c > 0) {
            const duw: number = c === 1 ? du0 : c === 2 ? du1 : du2;
            dux += duw * (cx - prevX);
            duy += duw * (cy - prevY);
            duz += duw * (cz - prevZ);
          }
          prevX = cx;
          prevY = cy;
          prevZ = cz;
        }
        const n: AutoMovieVector3Tuple = cross([dux, duy, duz], [dvx, dvy, dvz]);
        const length: number = norm(n);
        const regular: boolean =
          length > 0 && !AutoMovieGeometryMath.overflowsBinary64(length);
        return {
          position: [px, py, pz],
          normal: regular ? scale64(n, 1 / length) : [0, 0, 0],
          regular,
        };
      }
      const poly: AutoMovieBernsteinPolynomial64 =
          AutoMovieGeometryBernsteinGrid64.gridValue(grid, v),
        du: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
          AutoMovieGeometryBernsteinAlgebra64.tangent(poly),
          u,
        ),
        dv: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
          AutoMovieGeometryBernsteinGrid64.gridValue(cachedGridTangent!, v),
          u,
        ),
        n: AutoMovieVector3Tuple = cross(du, dv),
        length: number = norm(n);
      // A cross product of finite tangents can overflow binary64.
      const regular: boolean =
        length > 0 && !AutoMovieGeometryMath.overflowsBinary64(length);
      return {
        position: AutoMovieGeometryBernsteinAlgebra64.value(poly, u),
        normal: regular ? scale64(n, 1 / length) : [0, 0, 0],
        regular,
      };
    };

    function fresh(): IAutoMovieBicubicAtlasTessellation64.IChunk {
      return {
        patch: patch.id,
        vertexStart: cursor.nextIndex,
        positions: [],
        normals: [],
        physicalVertexIds: [],
        indices: [],
        ...(input.retainTriangleParameters ? { triangleParameters: [] } : {}),
        ...(input.retainPatchCoefficients && flatGrid !== undefined
          ? {
              patchCoefficients: Array.from(
                { length: 4 },
                (_: unknown, r: number): [number, number, number][] =>
                  Array.from(
                    { length: 4 },
                    (__: unknown, c: number): [number, number, number] => {
                      const o: number = (r * 4 + c) * 3;
                      return [flatGrid[o]!, flatGrid[o + 1]!, flatGrid[o + 2]!];
                    },
                  ),
              ),
            }
          : input.retainPatchCoefficients && grid.length === 4
            ? {
                patchCoefficients: grid.map(
                  (
                    row: AutoMovieBernsteinPolynomial64,
                  ): [number, number, number][] =>
                    row.map(
                      (
                        point: AutoMovieVector3Tuple,
                      ): [number, number, number] => [
                        point[0],
                        point[1],
                        point[2],
                      ],
                    ),
                ),
              }
            : {}),
        faceRanges: [],
        diagnostics: [],
        counts: {
          cells: 0,
          retainedCoarseCells: 0,
          vertices: 0,
          triangles: 0,
          omittedZeroAreaTriangles: 0,
          unresolvedVertexNormals: 0,
          maxErrorBoundMm: 0,
        },
      };
    }
    let chunk: IAutoMovieBicubicAtlasTessellation64.IChunk = fresh();
    function qualify(): void {
      chunk.diagnostics.push(
        "Canonical position identity is separate from analytic normal fans; sides without a stated fan share the normal of the first emitted one. Outward orientation, G1, immersion, embedding and original-source fidelity are unverified.",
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
    for (const diagnostic of plan.diagnostics) {
      const reason: string = `${patch.id}: ${diagnostic}`;
      chunk.diagnostics.push(reason);
      summary.diagnostics.push(reason);
    }
    for (const diagnostic of boundary.diagnostics.get(patch.id) ?? []) {
      const reason: string = `${patch.id}: ${diagnostic}`;
      chunk.diagnostics.push(reason);
      summary.diagnostics.push(reason);
    }
    if (
      patchEdges[p]!.some(
        (edge: IAutoMovieBicubicAtlas64.IEdge | undefined): boolean =>
          edge !== undefined && excessiveIncidence.has(edge.authority),
      )
    )
      chunk.diagnostics.push(
        "A canonical open boundary interval has more than two incidents; geometry remains without a manifold claim.",
      );
    try {
      const horizontal: Map<number, Set<number>> = new Map(),
        vertical: Map<number, Set<number>> = new Map();
      for (const cell of plan.cells) {
        addLineStation(horizontal, cell.v0, cell.u0);
        addLineStation(horizontal, cell.v0, cell.u1);
        addLineStation(horizontal, cell.v1, cell.u0);
        addLineStation(horizontal, cell.v1, cell.u1);
        addLineStation(vertical, cell.u0, cell.v0);
        addLineStation(vertical, cell.u0, cell.v1);
        addLineStation(vertical, cell.u1, cell.v0);
        addLineStation(vertical, cell.u1, cell.v1);
      }
      const phaseMaps: Map<number, IAutoMovieCanonicalBoundaryPhase64[]>[] = [
        new Map(),
        new Map(),
        new Map(),
        new Map(),
      ];
      for (let side: number = 0; side < 4; side++) {
        const edge: IAutoMovieBicubicAtlas64.IEdge | undefined = patchEdges[p]![side],
          occurrence: IAutoMovieBicubicAtlas64.IOccurrence | undefined = occurrences[p]![side];
        if (!edge || !occurrence) continue;
        if (edge.roundedCollisions)
          chunk.diagnostics.push(
            `Rounded-coincident canonical phase views: ${edge.roundedCollisions}; exact identities remain distinct`,
          );
        const { start, end }: IAutoMovieBicubicAtlas64.IOccurrence["binding"] =
          occurrence.binding;
        const direction: number = Math.sign(end - start),
          first: IAutoMovieCanonicalBoundaryPhase64 = canonicalPhase64(
            start,
            end,
            0,
          ),
          last: IAutoMovieCanonicalBoundaryPhase64 = canonicalPhase64(
            start,
            end,
            1,
          );
        for (const phase of edge.samples) {
          // Exact interval membership is checked by local(), not by its rounded view.
          if (
            comparePhase(phase, first) * direction < 0 ||
            comparePhase(phase, last) * direction > 0
          )
            continue;
          let t: number;
          try {
            t =
              occurrence.requests.get(phase.key) ??
              canonicalLocal64(start, end, phase);
          } catch (error) {
            const reason: string = `${patch.id}: arithmetic-unprocessed: boundary request ${phase.key}: ${error instanceof Error ? error.message : "unrepresentable inverse"}`;
            chunk.diagnostics.push(reason);
            summary.diagnostics.push(reason);
            if (!unprocessed.has(p)) {
              unprocessed.add(p);
              summary.omittedPatches++;
            }
            continue;
          }
          const phases: IAutoMovieCanonicalBoundaryPhase64[] = phaseMaps[side]!.get(t) ??
            [];
          phases.push(phase);
          phaseMaps[side]!.set(t, phases);
          if (side % 2 === 0) addLineStation(horizontal, side === 0 ? 0 : 1, t);
          else addLineStation(vertical, side === 1 ? 1 : 0, t);
        }
        for (const phases of phaseMaps[side]!.values())
          phases.sort(
            (
              a: IAutoMovieCanonicalBoundaryPhase64,
              b: IAutoMovieCanonicalBoundaryPhase64,
            ): number => comparePhase(a, b) * direction,
          );
      }
      const hs: Map<number, number[]> = new Map();
      for (const [k, s] of horizontal)
        hs.set(k, [...s].sort((a: number, b: number): number => a - b));
      const vs: Map<number, number[]> = new Map();
      for (const [k, s] of vertical)
        vs.set(k, [...s].sort((a: number, b: number): number => a - b));
      const local: Map<string, IAutoMovieBicubicAtlas64.IVertex> = new Map();
      const vertex: (
        sample: IAutoMovieBicubicAtlas64.ISample,
      ) => IAutoMovieBicubicAtlas64.IVertex = bicubicAtlasVertex64(
        input,
        prepared,
        registered,
        p,
        patch,
        phaseMaps,
        local,
        cursor,
        (): IAutoMovieBicubicAtlasTessellation64.IChunk => chunk,
        patchJet,
      );
      const patchOccurrences = occurrences[p]!;
      const pushPoint = (
        target: IAutoMovieBicubicAtlas64.ISample[],
        u: number,
        v: number,
      ): void => {
        const side: number = atlasSampleSide(patchOccurrences, u, v);
        const phases: IAutoMovieCanonicalBoundaryPhase64[] | undefined =
          side < 0 ? undefined : phaseMaps[side]!.get(side % 2 === 0 ? u : v);
        if (phases === undefined) {
          target.push({ u, v });
          return;
        }
        if (side < 2) {
          for (let k: number = 0; k < phases.length; ++k)
            target.push({ u, v, side, phase: phases[k]! });
        } else {
          for (let k: number = phases.length - 1; k >= 0; --k)
            target.push({ u, v, side, phase: phases[k]! });
        }
      };

      for (const cell of plan.cells) {
        const cellBoundary: IAutoMovieBicubicAtlas64.ISample[] = [];
        // Bottom edge: u0..u1 at v0 (inclusive).
        const bottom = hs.get(cell.v0)!;
        const bLo: number = searchSorted(bottom, cell.u0, "left");
        const bHi: number = searchSorted(bottom, cell.u1, "right");
        for (let k: number = bLo; k < bHi; ++k)
          pushPoint(cellBoundary, bottom[k]!, cell.v0);
        // Right edge: v0..v1 at u1 (skip first).
        const right = vs.get(cell.u1)!;
        const rLo: number = searchSorted(right, cell.v0, "left");
        const rHi: number = searchSorted(right, cell.v1, "right");
        for (let k: number = rLo + 1; k < rHi; ++k)
          pushPoint(cellBoundary, cell.u1, right[k]!);
        // Top edge: u1..u0 at v1 (skip first).
        const top = hs.get(cell.v1)!;
        const tLo: number = searchSorted(top, cell.u0, "left");
        const tHi: number = searchSorted(top, cell.u1, "right");
        for (let k: number = tHi - 2; k >= tLo; --k)
          pushPoint(cellBoundary, top[k]!, cell.v1);
        // Left edge: v1..v0 at u0 (skip first and last).
        const left = vs.get(cell.u0)!;
        const lLo: number = searchSorted(left, cell.v0, "left");
        const lHi: number = searchSorted(left, cell.v1, "right");
        for (let k: number = lHi - 2; k > lLo; --k)
          pushPoint(cellBoundary, cell.u0, left[k]!);

        let counted: boolean = false;
        for (const samples of triangulateParameterCell64(
          cellBoundary,
          (sample: IAutoMovieBicubicAtlas64.ISample): [number, number] => [
            sample.u,
            sample.v,
          ],
        )) {
          if (chunk.counts.vertices + 3 > input.maxVerticesPerChunk) {
            qualify();
            yield chunk;
            chunk = fresh();
          }
          const a: IAutoMovieBicubicAtlas64.IVertex = vertex(samples[0]),
            b: IAutoMovieBicubicAtlas64.IVertex = vertex(samples[1]),
            c: IAutoMovieBicubicAtlas64.IVertex = vertex(samples[2]);
          let range: IAutoMovieBicubicAtlas64.IRange | undefined = chunk.faceRanges.at(
            -1,
          );
          if (
            !range ||
            range.u0 !== cell.u0 ||
            range.u1 !== cell.u1 ||
            range.v0 !== cell.v0 ||
            range.v1 !== cell.v1
          ) {
            range = {
              patch: patch.id,
              u0: cell.u0,
              u1: cell.u1,
              v0: cell.v0,
              v1: cell.v1,
              approximationBoundMm: cell.error,
              triangleStart: chunk.indices.length / 3,
              triangleCount: 0,
              omittedZeroAreaTriangles: 0,
            };
            chunk.faceRanges.push(range);
            if (!counted) {
              counted = true;
              chunk.counts.cells++;
              if (cell.error > input.toleranceMm)
                chunk.counts.retainedCoarseCells++;
            }
            chunk.counts.maxErrorBoundMm = Math.max(
              chunk.counts.maxErrorBoundMm,
              cell.error,
            );
          }
          const pa = a.position;
          const pb = b.position;
          const pc = c.position;
          const area: number = norm(
            cross(
              [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]],
              [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]],
            ),
          );
          // A norm is nonnegative unless its cross product overflowed.
          if (area < 0 || AutoMovieGeometryMath.overflowsBinary64(area))
            throw new Error("overflowed triangle arithmetic");
          if (area === 0) {
            chunk.counts.omittedZeroAreaTriangles++;
            range.omittedZeroAreaTriangles++;
          } else {
            chunk.indices.push(a.index, b.index, c.index);
            if (chunk.triangleParameters !== undefined)
              for (const sample of samples)
                chunk.triangleParameters.push(sample.u, sample.v);
            chunk.counts.triangles++;
            range.triangleCount++;
            summary.triangles++;
          }
        }
      }
    } catch (error) {
      const message: string =
        error instanceof Error ? error.message : "unresolved emission";
      const reason: string = `${patch.id}: ${message.startsWith("resource-unprocessed:") ? message : `arithmetic-unprocessed: ${message}`}`;
      chunk.diagnostics.push(reason);
      summary.diagnostics.push(reason);
      if (!unprocessed.has(p)) {
        unprocessed.add(p);
        summary.omittedPatches++;
      }
    }
    qualify();
    yield chunk;
    for (const edge of patchEdges[p]!)
      for (const phase of edge?.samples ?? []) {
        const point: string = root(`authority:${edge!.authority}:${phase.key}`);
        if (lastUses.get(point) !== p) continue;
        fanVertices.delete(point);
        boundary.positions.delete(point);
      }
  }
  return summary;
}

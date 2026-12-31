import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlas64,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import type { IAutoMovieBicubicAtlasPlan64 } from "../../../geometry/surface/IAutoMovieBicubicAtlasPlan64";
import type {
  IAutoMovieBicubicAtlasRegistry64,
} from "../../../geometry/surface/IAutoMovieBicubicAtlasRegistry64";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { searchSorted } from "../../sorted-search/searchSorted";
import { hasTriangleArea } from "../../triangle-geometry/hasTriangleArea";
import { addLineStation } from "../addLineStation";
import * as localModule from "../engineCanonicalBoundary64/local";
import { atlasPhaseRange } from "../engineCurve/atlasPhaseRange";
import { atlasSampleSide } from "../engineCurve/atlasSampleSide";
import { bicubicAtlasVertex64 } from "../engineCurve/bicubicAtlasVertex64";
import type { IBicubicJet64 } from "../engineCurve/IBicubicJet64";
import { prepareBicubicJet64 } from "../engineCurve/prepareBicubicJet64";
import { subnormalPatchNormal64 } from "../engineCurve/subnormalPatchNormal64";
import { triangulateParameterCell64 } from "../engineCurve/triangulateParameterCell64";
import { clone } from "../engineCurveMath64/clone";
import { scale } from "../engineCurveMath64/scale";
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

  const {
    lastUses,
    patchEdges,
    occurrences,
    excessiveIncidence,
    summary,
    unprocessed,
    comparePhase,
  }: IAutoMovieBicubicAtlasRegistry64.IResult = registered;

  // Each root can be shared by several authorities at a corner.
  const releases: string[][] = [];
  for (const [point, last] of lastUses)
    (releases[last] ??= new Array<string>()).push(point);
  const cursor: IEmitCursor = { nextIndex: input.vertexOffset ?? 0 };
  // The published corners of the triangle whose area is being decided.
  const corners: Float64Array = new Float64Array(9);
  for (let p: number = 0; p < plans.length; p++) {
    const plan: IAutoMovieBicubicAtlas64.IPlan = plans[p]!,
      patch: IAutoMovieBicubicAtlas64.IPatch = input.patches[p]!;
    // Read each patch's rows of controls once instead of on every emitted vertex.
    const grid: AutoMovieBernsteinGrid64 = [...plan.grid];
    // The patch parameters run from zero to one.
    const read: ReturnType<typeof prepareBicubicJet64> = prepareBicubicJet64(
      grid,
      1,
      1,
    );
    const patchJet = (_patchIndex: number, u: number, v: number): IEmitJetResult => {
      const { position, uPartial, vPartial }: IBicubicJet64 = read(u, v);
      const n: AutoMovieVector3Tuple = cross(uPartial, vPartial);
      const length: number = norm(n);
      // A cross product of finite tangents can overflow binary64.
      const regular: boolean =
        length > 0 && !AutoMovieGeometryMath.overflowsBinary64(length);
      return {
        position,
        normal: regular
          ? subnormalPatchNormal64(length, n[0], n[1], n[2]) ?? scale(n, 1 / length)
          : [0, 0, 0],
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
        ...(input.retainPatchCoefficients
          ? {
              patchCoefficients: grid.map(
                (
                  row: AutoMovieBernsteinPolynomial64,
                ): AutoMovieBernsteinPolynomial64 => row.map(clone),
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
        const direction: number = Math.sign(end - start);
        const [lo, hi] = atlasPhaseRange(edge.samples, occurrence.binding, comparePhase);
        for (let i: number = lo; i < hi; ++i) {
          const phase: IAutoMovieCanonicalBoundaryPhase64 = edge.samples[i]!;
          let t: number;
          try {
            t =
              occurrence.requests.get(phase.key) ??
              localModule.local(start, end, phase);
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
          corners.set(a.position, 0);
          corners.set(b.position, 3);
          corners.set(c.position, 6);
          if (hasTriangleArea(corners, 0)) {
            chunk.indices.push(a.index, b.index, c.index);
            if (chunk.triangleParameters !== undefined)
              for (const sample of samples)
                chunk.triangleParameters.push(sample.u, sample.v);
            chunk.counts.triangles++;
            range.triangleCount++;
            summary.triangles++;
          } else {
            chunk.counts.omittedZeroAreaTriangles++;
            range.omittedZeroAreaTriangles++;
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
    const finished: string[] | undefined = releases[p];
    if (finished !== undefined) {
      for (const point of finished) {
        fanVertices.delete(point);
        boundary.positions.delete(point);
      }
      finished.length = 0;
    }
    yield chunk;
  }
  return summary;
}

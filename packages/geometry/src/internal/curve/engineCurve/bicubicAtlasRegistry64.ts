import {
  type IAutoMovieBicubicAtlas64,
  type IAutoMovieBicubicAtlasTessellation64,
  type IAutoMovieCanonicalBoundary64,
  type IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import type { IAutoMovieBicubicAtlasPlan64 } from "../../../geometry/surface/IAutoMovieBicubicAtlasPlan64";
import type {
  IAutoMovieBicubicAtlasRegistry64,
} from "../../../geometry/surface/IAutoMovieBicubicAtlasRegistry64";
import { partition as partitionCanonicalBoundary64 } from "../engineCanonicalBoundary64/partition";
import { phase as canonicalPhase64 } from "../engineCanonicalBoundary64/phase";
import type { IBicubicAtlasRegistry64Part } from "./IBicubicAtlasRegistry64Part";

/**
 * Register edge phases, incidence and the last use of each boundary point.
 *
 * Runs before atlas emission.
 */
export function bicubicAtlasRegistry64(
  input: IAutoMovieBicubicAtlasTessellation64.IInput,
  prepared: IAutoMovieBicubicAtlasPlan64.IResult,
): IAutoMovieBicubicAtlasRegistry64.IResult {
  const { plans, boundary }: IAutoMovieBicubicAtlasPlan64.IResult = prepared;
  const { bindings, root }: typeof boundary = boundary;
  const edges: Map<string, IAutoMovieBicubicAtlas64.IEdge> = new Map();
  const patchEdges: (IAutoMovieBicubicAtlas64.IEdge | undefined)[][] = plans.map(
    (): (IAutoMovieBicubicAtlas64.IEdge | undefined)[] => [],
  );
  const occurrences: (IAutoMovieBicubicAtlas64.IOccurrence | undefined)[][] =
    plans.map((): (IAutoMovieBicubicAtlas64.IOccurrence | undefined)[] => []);
  for (let p: number = 0; p < plans.length; p++) {
    const plan: IAutoMovieBicubicAtlas64.IPlan = plans[p]!,
      patch: IAutoMovieBicubicAtlas64.IPatch = input.patches[p]!;
    for (let side: number = 0; side < 4; side++) {
      const touching: IAutoMovieBicubicAtlas64.ICell[] = plan.cells.filter(
        (c: IAutoMovieBicubicAtlas64.ICell): boolean =>
          side === 0
            ? c.v0 === 0
            : side === 1
              ? c.u1 === 1
              : side === 2
                ? c.v1 === 1
                : c.u0 === 0,
      );
      if (!touching.length) continue;
      const binding: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding =
          bindings.get(`${patch.id}:${side}`)!,
        occurrence: IAutoMovieBicubicAtlas64.IOccurrence = {
          patch: p,
          side,
          requests: new Map(),
          binding,
        };
      let edge: IAutoMovieBicubicAtlas64.IEdge | undefined = edges.get(
        binding.authority,
      );
      if (!edge) {
        edge = {
          authority: binding.authority,
          incidents: [],
          phases: new Map(),
          samples: [],
          roundedCollisions: 0,
          last: p,
        };
        edges.set(binding.authority, edge);
      }
      edge.incidents.push(occurrence);
      edge.last = p;
      patchEdges[p]![side] = edge;
      occurrences[p]![side] = occurrence;
      for (const c of touching)
        for (const t of side % 2 === 0 ? [c.u0, c.u1] : [c.v0, c.v1]) {
          const phase: IAutoMovieCanonicalBoundaryPhase64 = canonicalPhase64(
            binding.start,
            binding.end,
            t,
          );
          edge.phases.set(phase.key, phase);
          occurrence.requests.set(phase.key, t);
        }
    }
  }
  // Numeric views order distinct doubles; exact dyadic keys break rounded ties.
  // The registered keys were admitted by Q.phase, so their bounded encoding is known.
  function comparePhase(
    a: IAutoMovieCanonicalBoundaryPhase64,
    b: IAutoMovieCanonicalBoundaryPhase64,
  ): number {
    if (a.value !== b.value) return a.value < b.value ? -1 : 1;
    const parts: IBicubicAtlasRegistry64Part[] = [a, b].map(
      (q: IAutoMovieCanonicalBoundaryPhase64): { n: bigint; e: number } => {
        const split: number = q.key.indexOf("p");
        return {
          n: BigInt(`0x${q.key.slice(2, split)}`),
          e: Number(q.key.slice(split + 1)),
        };
      },
    );
    const exponent: number = Math.min(parts[0]!.e, parts[1]!.e),
      difference: bigint =
        (parts[0]!.n << BigInt(parts[0]!.e - exponent)) -
        (parts[1]!.n << BigInt(parts[1]!.e - exponent));
    return difference < 0n ? -1 : difference > 0n ? 1 : 0;
  }
  const lastUses: Map<string, number> = new Map();
  for (const edge of edges.values()) {
    edge.samples = [...edge.phases.values()].sort(comparePhase);
    for (const phase of edge.samples) {
      const point: string = root(`authority:${edge.authority}:${phase.key}`);
      lastUses.set(point, Math.max(edge.last, lastUses.get(point) ?? 0));
    }
    edge.roundedCollisions = edge.samples.reduce(
      (
        count: number,
        q: IAutoMovieCanonicalBoundaryPhase64,
        i: number,
      ): number =>
        count + (i > 0 && edge.samples[i - 1]!.value === q.value ? 1 : 0),
      0,
    );
  }
  const excessiveIncidence: Set<string> = new Set();
  for (const edge of edges.values()) {
    const uses: [
      readonly {
        id: string;
        authority: string;
        start: number;
        end: number;
        walk: 1 | -1;
      }[],
    ][0] = edge.incidents.map(
      (
        occurrence: IAutoMovieBicubicAtlas64.IOccurrence,
        i: number,
      ): [
        readonly {
          id: string;
          authority: string;
          start: number;
          end: number;
          walk: 1 | -1;
        }[],
      ][0][number] => ({
        id: `${i}`,
        authority: edge.authority,
        start: occurrence.binding.start,
        end: occurrence.binding.end,
        walk: occurrence.side < 2 ? 1 : -1,
      }),
    );
    if (
      partitionCanonicalBoundary64(uses).atoms.some(
        (
          atom: IAutoMovieCanonicalBoundary64.IPartitionResult["atoms"][number],
        ): boolean => atom.uses.length > 2,
      )
    )
      excessiveIncidence.add(edge.authority);
  }
  const retainedCoarseCells: number = plans.reduce(
    (sum: number, plan: IAutoMovieBicubicAtlas64.IPlan): number =>
      sum +
      plan.cells.filter((cell: IAutoMovieBicubicAtlas64.ICell): boolean => cell.error > input.toleranceMm)
        .length,
    0,
  );
  const summary: IAutoMovieBicubicAtlasTessellation64.ISummary = {
    patches: plans.length,
    omittedPatches: plans.filter((p: IAutoMovieBicubicAtlas64.IPlan): boolean =>
      p.diagnostics.some(
        (message: string): boolean =>
          !message.startsWith("approximation-unqualified:"),
      ),
    ).length,
    approximationQualified: retainedCoarseCells === 0,
    retainedCoarseCells,
    vertices: 0,
    triangles: 0,
    diagnostics: [],
  };
  const unprocessed: Set<number> = new Set(
    plans.flatMap((plan: IAutoMovieBicubicAtlas64.IPlan, p: number): number[] =>
      plan.diagnostics.some(
        (message: string): boolean =>
          !message.startsWith("approximation-unqualified:"),
      )
        ? [p]
        : [],
    ),
  );

  return {
    edges,
    lastUses,
    patchEdges,
    occurrences,
    comparePhase,
    excessiveIncidence,
    summary,
    unprocessed,
  };
}

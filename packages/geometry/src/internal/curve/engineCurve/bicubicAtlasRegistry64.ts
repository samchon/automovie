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
import { atlasPhaseRange } from "./atlasPhaseRange";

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
  const patchEdges: IAutoMovieBicubicAtlasRegistry64.IResult["patchEdges"] = [];
  const occurrences: IAutoMovieBicubicAtlasRegistry64.IResult["occurrences"] = [];
  const unprocessed: Set<number> = new Set();
  let retainedCoarseCells: number = 0;
  for (let p: number = 0; p < plans.length; p++) {
    const plan: IAutoMovieBicubicAtlas64.IPlan = plans[p]!;
    patchEdges.push([]);
    occurrences.push([]);
    if (plan.diagnostics.some(
      (message: string): boolean => !message.startsWith("approximation-unqualified:"),
    )) unprocessed.add(p);
    if (plan.cells.length === 0) continue;
    const id: string = input.patches[p]!.id;
    const parameters: Set<number>[] = [];
    for (const cell of plan.cells) {
      if (cell.error > input.toleranceMm) ++retainedCoarseCells;
      if (cell.v0 === 0) (parameters[0] ??= new Set<number>()).add(cell.u0).add(cell.u1);
      if (cell.u1 === 1) (parameters[1] ??= new Set<number>()).add(cell.v0).add(cell.v1);
      if (cell.v1 === 1) (parameters[2] ??= new Set<number>()).add(cell.u0).add(cell.u1);
      if (cell.u0 === 0) (parameters[3] ??= new Set<number>()).add(cell.v0).add(cell.v1);
    }
    for (let side: number = 0; side < 4; side++) {
      const requested: Set<number> | undefined = parameters[side];
      if (requested === undefined) continue;
      const binding: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding =
          bindings.get(`${id}:${side}`)!,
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
      for (const t of requested) {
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
    if (a.key === b.key) return 0;
    const splitA: number = a.key.indexOf("p");
    const splitB: number = b.key.indexOf("p");
    const nA: bigint = BigInt(`0x${a.key.slice(2, splitA)}`);
    const eA: number = Number(a.key.slice(splitA + 1));
    const nB: bigint = BigInt(`0x${b.key.slice(2, splitB)}`);
    const eB: number = Number(b.key.slice(splitB + 1));
    const exponent: number = Math.min(eA, eB);
    const difference: bigint =
      (nA << BigInt(eA - exponent)) - (nB << BigInt(eB - exponent));
    return difference < 0n ? -1 : difference > 0n ? 1 : 0;
  }
  const lastUses: Map<string, number> = new Map();
  const excessiveIncidence: Set<string> = new Set();
  for (const edge of edges.values()) {
    const samples: IAutoMovieCanonicalBoundaryPhase64[] =
      [...edge.phases.values()].sort(comparePhase);
    edge.samples = samples;
    // A final full binding uses every sample. Partial bindings can end earlier
    // on one part of the same authority, including when their walks reverse.
    const { start, end } = edge.incidents.at(-1)!.binding;
    let latest: number[] | undefined;
    const coversAll: boolean =
      (start === 0 && end === 1) || (start === 1 && end === 0);
    if (edge.incidents.length > 1 && !coversAll) {
      latest = new Array<number>(samples.length);
      for (const incident of edge.incidents) {
        const [lo, hi] = atlasPhaseRange(samples, incident.binding, comparePhase);
        latest.fill(incident.patch, lo, hi);
      }
    }
    for (let i: number = 0; i < samples.length; ++i) {
      const phase: IAutoMovieCanonicalBoundaryPhase64 = samples[i]!;
      const point: string = root(`authority:${edge.authority}:${phase.key}`);
      lastUses.set(point, Math.max(latest?.[i] ?? edge.last, lastUses.get(point) ?? 0));
      if (i > 0 && samples[i - 1]!.value === phase.value) ++edge.roundedCollisions;
    }
    if (edge.incidents.length <= 2) continue;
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
  const summary: IAutoMovieBicubicAtlasTessellation64.ISummary = {
    patches: plans.length,
    omittedPatches: unprocessed.size,
    approximationQualified: retainedCoarseCells === 0,
    retainedCoarseCells,
    vertices: 0,
    triangles: 0,
    diagnostics: [],
  };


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

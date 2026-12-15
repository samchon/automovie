import type { IHumanModeACoverageEntry } from "./IHumanModeACoverageEntry";
import type { IHumanModeADiagnostics } from "./IHumanModeADiagnostics";
import type { IHumanModeAUpdate } from "./IHumanModeAUpdate";
import type { IHumanShapeScatter } from "./IHumanShapeScatter";

/**
 * A prepared Mode-A evaluator over one fixed master topology: per-vertex
 * section coordinates baked once, then closed-form re-evaluation per slider
 * update.
 */
export interface IHumanModeAEvaluator {
  /** Covered master vertex indices, ascending. */
  readonly vertices: Uint32Array;

  /** The covered vertex count. */
  readonly covered: number;

  /** Number of served Mode-A wall owner families. */
  readonly ownerCount: number;

  /** Total deduplicated material stations across all served owners. */
  readonly uniqueStationCount: number;

  /** Number of owners whose station domain was recovered via geometric search. */
  readonly recoveredDomainCount: number;

  /** Per-owner coverage, keyed by the master mesh's owner names. */
  readonly coverage: ReadonlyMap<string, IHumanModeACoverageEntry>;

  /** Whether one master vertex is served by the evaluator. */
  covers(vertex: number): boolean;

  /**
   * Evaluate the covered vertices' rest positions at one slider update.
   *
   * @param update The owner-keyed wall-scaling parameters; its key set must
   *   equal the served owner set.
   * @param out Optional reused output buffer of at least `3 * covered`
   *   entries; a fresh array is allocated when absent. On a refused update
   *   the buffer's contents are unspecified.
   * @param diagnostics Optional per-call work counter accumulator.
   * @returns The sparse rest-position scatter over the covered vertices.
   */
  evaluate(
    update: IHumanModeAUpdate,
    out?: Float64Array,
    diagnostics?: IHumanModeADiagnostics,
  ): IHumanShapeScatter;

  /**
   * Evaluate only active (non-verbatim) owners directly into full-mesh
   * `outPositions`, recording modified vertices into `dirtyList` via
   * `dirtyStamp` and setting active master owner indices in `activeOwnerMask`.
   *
   * Skips all verbatim owners completely with zero per-vertex copy or
   * comparison work while producing bit-identical positions.
   *
   * @returns Updated `dirtyCount` after appending newly written vertices.
   */
  evaluateActive?(
    update: IHumanModeAUpdate,
    outPositions: Float64Array,
    dirtyStamp: Uint32Array,
    stampValue: number,
    dirtyList: Uint32Array,
    dirtyCount: number,
    activeOwnerMask: Uint8Array,
    diagnostics?: IHumanModeADiagnostics,
  ): number;
}

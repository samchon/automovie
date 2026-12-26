import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasuringGround } from "../statement-measuring/IMeasuringGround";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IStatedTie } from "./IStatedTie";

/** Invariant topology and sweep metadata prepared once for a stated coupling. */
export interface ITieGround {
  /** Number of the coupling statement in `staging.statements`. */
  readonly statement: number;

  /** Whether every referenced relation member resolved to a relation statement. */
  readonly valid: boolean;

  /** Resolved coupling as a single-coupling rig over its members. */
  readonly tie: IStatedTie;

  /** Relation hold asks backing each direction member. */
  readonly holds: Extract<StatementAsk, { readonly type: "tie" }>["holds"];

  /** Invariant findings emitted while resolving the tie's holds and surfaces. */
  readonly findings: readonly StagedFinding[];

  /** All frames referenced by `holds`. */
  readonly frames: readonly IAutoMovieResolvedFrame[];

  /** Inner `held` derived frames inside `frames`. */
  readonly held: readonly IAutoMovieResolvedFrameDerived[];

  /** Whether any frame or held sub-frame reads a body mass group. */
  readonly hasMassFrames: boolean;

  /** Fixed link indices per body referenced directly by `frames`. */
  readonly staticSweepRead: ReadonlyMap<number, ReadonlySet<number>>;

  /** Prebuilt per-body sweep plan when `!hasMassFrames`, else `null`. */
  readonly staticSweepPlan: readonly (IMeasuringGround.ISweepBody | undefined)[] | null;

  /** Per-tie memoized link-mass tables and their findings for mass frames. */
  readonly massesCache: Map<
    number,
    {
      readonly masses: readonly IAutoMovieRigMass[];
      readonly findings: readonly StagedFinding[];
    }
  >;
}

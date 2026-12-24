import type {
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
  IAutoMovieMotionTakeProvenance,
} from "@automovie/interface";

/**
 * Trusted production authoring inputs for one replayable take.
 */
export interface IAutoMovieHostMotionTakeSource {
  /** Stable identity common to all takes in this production. */
  production: string;

  /** Stable identity unique among the authored alternatives. */
  take: string;

  /** Ordered forest for this source, including the selected sequence. */
  declarations: readonly IAutoMovieDeclaration[];

  /** The sequence to retain for replay. */
  sequence: string;

  /** Project-relative data dependencies not statically imported as modules. */
  assets: readonly string[];

  /** Explicit stable names and versions for callbacks read by the owner. */
  bindings: readonly {
    /** Stable provider ID. The `npm:` prefix is reserved for installed packages. */
    id: string;

    /** Exact version of provider behavior. */
    version: string;

    /** Bound function rebuilt by the trusted source module. */
    value: (...args: never[]) => unknown;
  }[];

  /** Stable IDs and exact string seeds of other authored owners and entities. */
  seeds: IAutoMovieMotionTakeProvenance["seeds"];

  /** Optional separately authored suffix and trusted parent registration. */
  branch?: {
    /** Production-relative path of the original saved artifact. */
    artifact: string;

    /** Production-relative trusted module that registered the original. */
    source: string;

    /** Use the saved parent occurrence for the film second and performer scope. */
    edit?: Omit<IAutoMovieCompilerMotion.IBranchEdit, "savedSecond">;

    /**
     * What happens after the saved second of a play whose scene names a staging. Its
     * second 0 is that second. A body of the same id and rig that states no `start`
     * begins in the state that the original has there.
     */
    staging?: IAutoMovieCompilerStaging.IRequest["staging"];
  };
}

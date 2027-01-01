import type {
  IAutoMovieCompilerFinding,
  IAutoMovieConstraintError,
  IAutoMovieFilmView,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieProductionReader,
  IAutoMovieResult,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";


/** Save, reopen and branch reproducible motion takes in a production. */
export namespace AutoMovieHostMotionTake {
  /** Files, root and optional creation mode for a single take operation. */
  export interface IOpenInput {
    /** Production root used to resolve the source, packages and artifact. */
    root: string;
    /**
     * Production-relative trusted module whose default export, or only exported
     * function, builds the {@link IAutoMovieHostMotionTakeSource}.
     */
    source: string;
    /** Production-relative path of the artifact to read or publish. */
    artifact: string;
    /** Omit to reopen. Creation requires an unused artifact destination. */
    create?:
      | {
          mode: "save";
          outputSeconds: number;
          entry?: number;
          side?: IAutoMovieMotionTakeAnchor["side"];
        }
      | { mode: "branch" };
    /** What this process loaded. Hand the same record to every take that it runs. */
    loaded: ILoaded;
    /** Stops the operation before the artifact is published. */
    signal?: AbortSignal;
  }

  /**
   * What one process loaded, as it was at the first load. The command that starts the
   * process creates it empty, and each take adds to it.
   *
   * Node keeps a module for the life of the process after its first load. A later take in
   * the same process therefore plays what was loaded first, whatever the files hold by then,
   * and has to be judged against that.
   */
  export interface ILoaded {
    /** SHA-256 of each source file by its absolute path. */
    readonly files: Map<string, string>;

    /** Identity of each installed package by the production root and the package. */
    readonly installs: Map<string, string>;
  }

  /** A retained production and the exact observation admitted for this take. */
  export interface IReplay {
    readonly production: IAutoMovieProductionReader;
    /** The replayed anchor in the current edit. */
    readonly anchor: IAutoMovieMotionTakeAnchor;
    /** Entry identifier in `production.layout.entries` for the replayed occurrence. */
    readonly entryId: string;
    /** Digest of the compiled staged motion for this take's play. */
    readonly motion: string;
    /**
     * The staging of the branch, compiled from the state at the saved second of the
     * original. Absent when the branch states none, or when a warning tells why
     * nothing of it can be drawn.
     */
    readonly restaged?: IAutoMovieStagingCompilation;
    /** The bodies of the scene. */
    readonly staged: IAutoMovieFilmView.IStaged;
  }

  /** An admitted artifact and the prepared runtime selected by its anchor. */
  export interface IOpenResult {
    /** The admitted take, including its input provenance. */
    take: IAutoMovieMotionTake;
    /** The runtime compiled from the trusted source. */
    replay: IReplay;
  }

  /** A cut admitted for playback before a motion take is published. */
  export interface ICutTimeline {
    readonly production: IAutoMovieProductionReader;
  }

  /** Independently usable data from a refused open, save or branch. */
  export interface IOpenFallback {
    /** Admitted edit when selection or replay refused after cut preparation. */
    cut?: ICutTimeline;
  }

  /**
   * Verify provenance and prepare replay of the authored edit.
   *
   * A saved take whose inputs changed is played as its source builds it today,
   * and a warning names each input that differs. Save and branch publish only
   * after admission. Open trusted source modules, which execute as production
   * code.
   *
   * @param props Production root, source and artifact paths, creation mode and what the
   *   process loaded.
   * @returns The admitted take and the prepared production.
   * @throws On inputs or an artifact that cannot be read.
   */
  export async function open(
    props: AutoMovieHostMotionTake.IOpenInput,
  ): Promise<
    IAutoMovieResult<
      IOpenResult,
      IAutoMovieConstraintError | IAutoMovieCompilerFinding,
      IOpenFallback | null
    >
  > {
    const { openMotionTake } = await import(
      "../internal/motionTake/openMotionTake"
    );
    return openMotionTake(props);
  }
}

import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCameraError,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerResult,
  IAutoMovieCompilerVerdict,
  IAutoMovieFilmEntryKey,
  IAutoMovieFilmFrameClock,
  IAutoMovieFilmSequenceKey,
  IAutoMovieFilmShotKey,
  IAutoMovieFilmView,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieMotionTakeProvenance,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";

/** Each operation requests only its dependencies from the current source. */
export interface IAutoMovieCompilerFilm {
  readonly clock: IAutoMovieFilmFrameClock;
  /** Resolve the edit clock without preparing display surfaces. */
  layout(sequence: IAutoMovieCompilerFilm.ISequence): IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.ILayout>;
  /** A standalone view. A push requiring a grid refuses without one. */
  view(
    shot: string | IAutoMovieShot | IAutoMovieFilmShotKey,
    filmSecond: number,
    grid?: IAutoMovieCompilerFilm.IGrid,
  ): IAutoMovieCompilerFilm.IResult<IAutoMovieFilmView>;
  /** A sequence declaration is local to the call. A string selects a stored id. */
  prepare(sequence: IAutoMovieCompilerFilm.ISequence): IAutoMovieCompilerFilm.IResult<IAutoMovieProductionReader>;
  /** Resolve played occurrences before any picture computation. */
  schedule(sequence: IAutoMovieCompilerFilm.ISequence): IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.ISchedule>;
  /** Grade a shot or a particular play. Preserve sampled and continuous evidence. */
  inspect(request: IAutoMovieCompilerFilm.ICheck): IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.IReport>;
  /** Refuse a gap, an absent side or an entry inactive at this instant. */
  anchor(
    occurrence: IAutoMovieCompilerFilm.IPlay,
    productionSecond: number,
    side: IAutoMovieMotionTakeAnchor["side"],
  ): IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.IAnchor>;
  /** Verify version, anchor, events and provenance against the retained production. */
  admit(request: IAutoMovieCompilerFilm.ITake): IAutoMovieCompilerFilm.IResult<IAutoMovieMotionTake>;
  /** Verify parent bytes, lineage and the full played prefix through the join. */
  branch(request: IAutoMovieCompilerFilm.IBranch): IAutoMovieCompilerFilm.IResult<IAutoMovieMotionTake>;
}

export declare namespace IAutoMovieCompilerFilm {
  type ISequence = string | IAutoMovieSequence | IAutoMovieFilmSequenceKey | IAutoMovieProductionReader;
  /** The reader retains the exact production even after editing a same-named sequence. */
  type IPlay = IAutoMovieFilmEntryKey | IRetainedPlay;
  interface IRetainedPlay {
    readonly production: IAutoMovieProductionReader;
    readonly entryId: string;
  }
  type IResult<Value> = IAutoMovieCompilerResult<Value, AutoMovieFilmFindingKind | "stale">;

  interface IGrid {
    readonly rate: IAutoMovieProductionFrameRate;
    /** First sample on the request's clock, in seconds. */
    readonly origin: number;
  }

  interface ILayout {
    readonly rate: IAutoMovieProductionFrameRate;
    /** Half-open output span in production seconds, starting at zero. */
    readonly duration: number;
    /** Entries remain distinct when the same shot is played twice. */
    readonly entries: readonly IEntry[];
  }

  interface IEntry {
    readonly entryId: string;
    /** Central production span in seconds, excluding handles. */
    readonly start: number;
    readonly end: number;
    /** Active interval including the transition handles. */
    readonly activeStart: number;
    readonly activeEnd: number;
  }

  interface ISchedule {
    readonly rate: IAutoMovieProductionFrameRate;
    /** Encoded frames only, in presentation order. */
    readonly frames: readonly IFrame[];
    /** Exact production end for presenting the closing limit. */
    readonly terminal: number;
  }

  interface IFrame {
    readonly productionSecond: number;
    /** One gap or play, or two plays in outgoing and incoming order. */
    readonly entries: readonly [string] | readonly [string, string];
    /** Source times per play. Empty for a gap. */
    readonly sources: readonly ISource[];
  }

  interface ISource {
    readonly entryId: string;
    readonly shotId: string;
    readonly shotSecond: number;
    readonly filmSecond: number;
  }

  interface ICheck {
    readonly subject: IAutoMovieFilmShotKey | IAutoMovieShot | IPlay;
    readonly target: string;
    /** Film seconds for an unedited shot, production seconds for a play. */
    readonly interval: readonly [start: number, end: number];
    /**
     * Null requires continuous evidence. Otherwise origin and interval are
     * both on the subject's clock, including the phase of the selected play.
     */
    readonly grid: IGrid | null;
    readonly representation: "proxy" | "display";
  }

  interface IReport {
    readonly request: ICheck;
    readonly verdict: IAutoMovieCompilerVerdict;
    /** Ordered film instants examined, including interpolation boundaries. */
    readonly samples: readonly number[];
    readonly findings: readonly (IAutoMovieCameraError | IAutoMovieCompilerFinding)[];
  }

  interface IAnchor extends ISource {
    /** Preserve the version 1 entry index and shot-local sourceSeconds on disk. */
    readonly saved: IAutoMovieMotionTakeAnchor;
  }

  interface ITake {
    readonly production: IAutoMovieProductionReader;
    readonly artifact: Uint8Array;
    readonly file: IAutoMovieMotionTakeProvenance.IFile;
    readonly provenance: IAutoMovieMotionTakeProvenance;
  }

  interface IBranch {
    readonly parent: ITake;
    readonly production: IAutoMovieProductionReader;
    readonly provenance: IAutoMovieMotionTakeProvenance;
    readonly join: IAnchor;
    /** Omit to create a new branch with this identity. */
    readonly saved?: Uint8Array;
    readonly take: string;
  }
}

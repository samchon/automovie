import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCameraError,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerResult,
  IAutoMovieCompilerVerdict,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieFilmDeliveryReceipt,
  IAutoMovieFilmEntryKey,
  IAutoMovieFilmFrameClock,
  IAutoMovieFilmSequenceKey,
  IAutoMovieFilmShotKey,
  IAutoMovieFilmView,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieMotionTakeProvenance,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSequence,
  IAutoMovieSequenceDisplay,
  IAutoMovieShot,
  IAutoMovieShotSourceOutput,
} from "@automovie/interface";

/** Each operation requests only its dependencies from the current source. */
export interface IAutoMovieCompilerFilm {
  readonly clock: IAutoMovieFilmFrameClock;
  /** Detach the staged scene and resolved shot together, preserving scoped ids. */
  display(
    shot: string | IAutoMovieShot | IAutoMovieFilmShotKey,
    grid?: IAutoMovieCompilerFilm.IGrid,
  ): IAutoMovieCompilerFilm.IResult<IAutoMovieShotSourceOutput>;
  /** Refuse gaps or conflicting shot ids that a contiguous list cannot carry. */
  playlist(sequence: IAutoMovieCompilerFilm.ISequence): IAutoMovieCompilerFilm.IResult<IAutoMovieSequenceDisplay>;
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
  /** Resolve source cues, contacts and footfalls per play, including both blend sides. */
  events(sequence: IAutoMovieCompilerFilm.ISequence): IAutoMovieCompilerFilm.IResult<readonly IAutoMovieCompilerFilm.IEvent[]>;
  /** Advance a proposed transport state. Commit it only after placement succeeds. */
  playback(
    clock: IAutoMovieCompilerFilm.ITransport,
    elapsedWallSeconds: number,
  ): IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.IPlayback>;
  /** Refuse an invalid clock before reading cues. Preserve individual failures in order. */
  audioStarts(
    clock: IAutoMovieCompilerFilm.ITransport,
    cues: readonly IAutoMovieCompilerFilm.ICue[],
    assets: readonly IAutoMovieCompilerFilm.IAsset[],
  ): IAutoMovieCompilerFilm.IResult<readonly IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.IStart | null>[]>;
  /** Grade a shot or a particular play. Preserve sampled and continuous evidence. */
  inspect(request: IAutoMovieCompilerFilm.ICheck): IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.IReport>;
  /** Refuse a gap, an absent side or an entry inactive at this instant. */
  anchor(
    occurrence: IAutoMovieCompilerFilm.IPlay,
    productionSecond: number,
    side: IAutoMovieMotionTakeAnchor["side"],
  ): IAutoMovieCompilerFilm.IResult<IAutoMovieCompilerFilm.IAnchor>;
  /** Resolve a first save from a checked occurrence without requiring parent bytes. */
  save(request: IAutoMovieCompilerFilm.ISave): IAutoMovieCompilerFilm.IResult<IAutoMovieMotionTake>;
  /** Verify version, anchor, events and provenance against the retained production. */
  admit(request: IAutoMovieCompilerFilm.ITake): IAutoMovieCompilerFilm.IResult<IAutoMovieMotionTake>;
  /** Verify parent bytes, lineage and the full played prefix through the join. */
  branch(request: IAutoMovieCompilerFilm.IBranch): IAutoMovieCompilerFilm.IResult<IAutoMovieMotionTake>;
  /** Reserve captures and bind destination channels before exchange writes bytes. */
  planDelivery(request: IAutoMovieFilmDeliveryPlan.IRequest): IAutoMovieCompilerFilm.IResult<IAutoMovieFilmDeliveryPlan>;
  /** Check decoded knots and source probes. Return a revised plan if refinement is needed. */
  assessDelivery(
    plan: IAutoMovieFilmDeliveryPlan,
    decoded: IAutoMovieFilmDeliveryPlan.IContent,
  ): IAutoMovieCompilerFilm.IResult<IAutoMovieFilmDeliveryReceipt | IAutoMovieFilmDeliveryPlan>;
}

export declare namespace IAutoMovieCompilerFilm {
  type ISequence = string | IAutoMovieSequence | IAutoMovieFilmSequenceKey | IAutoMovieProductionReader;
  /** The reader retains the exact production even after editing a same-named sequence. */
  type IPlay = IAutoMovieFilmEntryKey | IRetainedPlay;
  interface IRetainedPlay {
    readonly production: IAutoMovieProductionReader;
    readonly entryId: string;
  }
  type IResult<Value> = IAutoMovieCompilerResult<Value, AutoMovieFilmFindingKind>;

  interface IGrid {
    readonly rate: IAutoMovieProductionFrameRate;
    /** First sample on the request's clock, in seconds. */
    readonly origin: number;
  }

  interface ITransport {
    readonly clock: "film" | "production";
    /** Transport seconds in the selected domain, including the review end. */
    readonly interval: readonly [start: number, end: number];
    readonly second: number;
    /** Null requests continuous evaluation. Otherwise hold on this grid. */
    readonly grid: IGrid | null;
    /** Positive transport seconds per wall second. */
    readonly rate: number;
    readonly mode: "once" | "loop";
    readonly playing: boolean;
  }

  interface IPlayback {
    readonly next: ITransport;
    /** Actual placement time after grid selection or the exact closing limit. */
    readonly second: number;
    readonly side: "left" | "right";
  }

  interface ICue {
    readonly id: string;
    readonly asset: string;
    readonly digest: string;
    readonly clock: ITransport["clock"];
    /** Start and duration in transport seconds. */
    readonly start: number;
    /** Null requests the remaining source after the offset. */
    readonly duration: number | null;
    /** Source offset in seconds. */
    readonly offset: number;
    /** Positive source seconds per transport second. */
    readonly rate: number;
    /** Linear gain. */
    readonly gain: number;
    /**
     * Equal-power pan.
     *
     * @minimum -1
     * @maximum 1
     */
    readonly pan: number;
  }

  interface IAsset {
    readonly asset: string;
    readonly digest: string;
    /** Decoded source seconds. */
    readonly duration: number;
  }

  /** An ended cue returns null. Missing or mismatched assets refuse only their cues. */
  interface IStart extends Pick<ICue, "id" | "asset" | "digest" | "gain" | "pan"> {
    /** Wall seconds until the start. */
    readonly delay: number;
    /** Offset and remaining duration in source seconds. */
    readonly offset: number;
    readonly duration: number;
    /** Source seconds per wall second. */
    readonly playbackRate: number;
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
    /** Null for a gap. Both trims are in shot-local seconds. */
    readonly play: {
      readonly shotId: string;
      readonly playbackRate: number;
      readonly central: { readonly start: number; readonly duration: number };
      /** Whole visible source including both handles. */
      readonly trim: { readonly start: number; readonly duration: number };
      /** Active length in production seconds including both handles. */
      readonly played: number;
    } | null;
  }

  interface ISchedule {
    readonly rate: IAutoMovieProductionFrameRate;
    /** Encoded frames only, in presentation order. */
    readonly frames: readonly IFrame[];
    /** Exact production end for presenting the closing limit. */
    readonly terminal: number;
  }

  interface IFrame {
    /** Exact zero-based encoded index on the schedule rate. */
    readonly index: number;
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

  interface IEvent extends ISource {
    readonly id: string;
    readonly productionSecond: number;
    /** Null for a subframe occurrence outside the encoded frame range. */
    readonly frame: number | null;
    readonly action: IAutoMoviePerformanceReader.IEvent | null;
    /** The originating track event, independent of any performer or action. */
    readonly cue: IAutoMoviePerformanceReader.ICue | null;
    /** Physical occurrence before editing. Use shotSecond for shot-local windows. */
    readonly interaction: IAutoMoviePerformanceReader.IInteraction | null;
    /** Recompute listener, emitter and materials for each actual edit occurrence. */
    readonly sound: IAutoMovieProductionSoundEvent | null;
  }

  interface ICheck {
    readonly check: "framing" | "visibility" | "clearance" | "focus" | "exposure";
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
    /** Scoped visibility exceptions use the same clock as the half-open interval. */
    readonly occlusions?: readonly {
      readonly blocker: string;
      readonly interval: readonly [start: number, end: number];
      readonly reason: string;
    }[];
    /** Separately include the exact closing pose, without adding an encoded frame. */
    readonly terminal?: boolean;
  }

  interface IReport {
    readonly request: ICheck;
    readonly verdict: IAutoMovieCompilerVerdict | { readonly type: "sampled" | "empty" };
    /**
     * Intersect play frames with actual encoded indices. Retain a required
     * off-grid start independently, even if no encoded frame is in the span.
     */
    readonly samples: readonly ISample[];
    /** Time domains on the film clock, with actual shapes and limit sides. */
    readonly evidence: readonly IAutoMoviePerformanceReader.IEvidence[];
    readonly findings: readonly (IAutoMovieCameraError | IAutoMovieCompilerFinding)[];
  }

  interface ISample {
    readonly filmSecond: number;
    readonly productionSecond: number | null;
    readonly origin:
      | { readonly type: "frame"; readonly index: number }
      | { readonly type: "start" | "breakpoint" | "terminal" };
    readonly result: "passed" | "violated" | "excepted" | "undecided";
    readonly blocker: string | null;
    readonly sweep: ISweep | null;
  }

  /** Check the origin even for zero travel. Earlier uncertainty precludes a first hit. */
  type ISweep =
    | { readonly type: "clear" }
    | { readonly type: "initial-overlap"; readonly obstacle: string }
    | { readonly type: "hit"; readonly obstacle: string; readonly safeFraction: number; readonly unsafeFraction: number }
    | { readonly type: "uncertain"; readonly interval: readonly [number, number]; readonly reason: string };

  interface IAnchor extends ISource {
    /** Preserve the version 1 entry index and shot-local sourceSeconds on disk. */
    readonly saved: IAutoMovieMotionTakeAnchor;
  }

  /** The host supplies these expectations independently of any saved bytes. */
  interface IIdentity {
    readonly production: IAutoMovieProductionReader;
    readonly productionId: string;
    readonly take: string;
    readonly source: IAutoMovieMotionTake["source"];
    readonly provenance: IAutoMovieMotionTakeProvenance;
  }

  interface ISave extends IIdentity {
    readonly anchor: IAnchor;
  }

  interface ITake extends IIdentity {
    readonly artifact: Uint8Array;
    readonly file: IAutoMovieMotionTakeProvenance.IFile;
  }

  interface IBranch extends IIdentity {
    readonly parent: ITake;
    readonly join: IAnchor;
    /** Omit to create a new branch with this identity. */
    readonly saved?: Uint8Array;
  }
}

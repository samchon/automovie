import type { IAutoMovieError } from "../../errors/IAutoMovieError";
import type { IAutoMovieMotionHumanCue } from "../human/performance/IAutoMovieMotionHumanCue";
import type { IAutoMovieMotionAgenda } from "./IAutoMovieMotionAgenda";

/**
 * The film-second timetable of an agenda: each actor's walks and stays, every
 * station reservation, every object's owners, and each job that could not be
 * done with its named cause.
 *
 * It is a pure function of the agenda and its leg reader, so every read of it,
 * forward, backward or shuffled, and either side of a cut, sees the same
 * actors in the same places with the same owners.
 *
 * @todo Waits for the engine to report the begin, end and impact of any
 *   constraint. Then a declaration with its arguments, or a schedule over
 *   resources, replaces this type.
 */
export interface IAutoMovieMotionAgendaPlan {
  /** Each actor's jobs, in the agenda's actor order. */
  readonly actors: readonly IAutoMovieMotionAgendaPlan.IActor[];

  /** Every reservation, by station id, then start, then subject id. */
  readonly reservations: readonly IAutoMovieMotionAgendaPlan.IReservation[];

  /** Every object's owners, by object id, then start. */
  readonly owners: readonly IAutoMovieMotionAgendaPlan.IOwner[];

  /**
   * The release cue track of each station a `queue` job names, by station id:
   * one instant labelled `release` at the start of every reservation of that
   * station, in reservation order. Index `k` of the event is the `k`-th actor
   * served, which leaves the head of the line then.
   */
  readonly releases: Readonly<Record<string, IAutoMovieMotionHumanCue.IInstants>>;

  /** The work the plan took. */
  readonly counts: IAutoMovieMotionAgendaPlan.ICounts;
}

/** Parts of {@link IAutoMovieMotionAgendaPlan}. */
export namespace IAutoMovieMotionAgendaPlan {
  /** One actor's jobs. */
  export interface IActor {
    /** The subject id. */
    readonly subject: string;

    /** One entry per authored job, in authored order. */
    readonly jobs: readonly IJob[];
  }

  /** A job done or failed. */
  export type IJob = IDone | IFailed;

  /** A job done. */
  export interface IDone {
    /** Zero-based index of the job in the actor's agenda. */
    readonly job: number;

    /** The job's type. */
    readonly type: IAutoMovieMotionAgenda.IJob["type"];

    /** Done discriminant. */
    readonly status: "done";

    /** Film second the job's first walk begins. */
    readonly start: number;

    /** Film second its last walk or stay ends. */
    readonly end: number;

    /** Its walks, in order. */
    readonly legs: readonly ILeg[];

    /** Its stays at stations, in order. */
    readonly stays: readonly IStay[];
  }

  /** A job not done, with the cause. */
  export interface IFailed {
    /** Zero-based index of the job in the actor's agenda. */
    readonly job: number;

    /** The job's type. */
    readonly type: IAutoMovieMotionAgenda.IJob["type"];

    /** Failed discriminant. */
    readonly status: "failed";

    /** Why the job was not done. */
    readonly cause: ICause;
  }

  /** One walk between two places, on the film clock, half-open. */
  export interface ILeg {
    /** The place it leaves. */
    readonly from: string;

    /** The place it reaches. */
    readonly to: string;

    /** Film second it leaves. */
    readonly start: number;

    /** Film second it arrives. */
    readonly end: number;
  }

  /** One stay at a station. */
  export interface IStay {
    /** The station's id. */
    readonly station: string;

    /** Film second the actor arrives and starts to wait. */
    readonly arrive: number;

    /** Film second its reservation begins; `arrive` when it does not wait. */
    readonly start: number;

    /** Film second its reservation ends, excluded. */
    readonly end: number;
  }

  /** One station reservation, half-open on the film clock. */
  export interface IReservation {
    /** The station's id. */
    readonly station: string;

    /** The reserving subject. */
    readonly subject: string;

    /** The reserving job's index. */
    readonly job: number;

    /** Film second it begins. */
    readonly start: number;

    /** Film second it ends, excluded. */
    readonly end: number;
  }

  /** One owner of an object, half-open on the film clock. */
  export interface IOwner {
    /** The object's id. */
    readonly object: string;

    /** The owning subject. */
    readonly subject: string;

    /** The carry job's index. */
    readonly job: number;

    /** Film second the take begins. */
    readonly start: number;

    /**
     * Film second the give ends, excluded, or `null` when the carry failed
     * after the take, so the actor keeps the object for the rest of the film.
     */
    readonly end: number | null;
  }

  /** Why a job was not done. */
  export type ICause =
    | IUnreachable
    | IClosed
    | IElsewhere
    | IHeld
    | IAfter;

  /** No walk reaches the next place. */
  export interface IUnreachable {
    /** Unreachable discriminant. */
    readonly kind: "unreachable";

    /** The place walked from. */
    readonly from: string;

    /** The place not reached. */
    readonly to: string;

    /** Film second the walk was to leave. */
    readonly at: number;

    /** The leg reader's findings, as it gave them. */
    readonly errors: readonly IAutoMovieError[];
  }

  /**
   * The station never serves the actor after arrival: it closed, or stayed
   * closed, with the actor still waiting.
   */
  export interface IClosed {
    /** Closed discriminant. */
    readonly kind: "closed";

    /** The station's id. */
    readonly station: string;

    /** Film second the actor arrived. */
    readonly arrive: number;
  }

  /** The object is left at another station and never where the actor waits for it. */
  export interface IElsewhere {
    /** Elsewhere discriminant. */
    readonly kind: "elsewhere";

    /** The object's id. */
    readonly object: string;

    /** The station it stands at. */
    readonly at: string;
  }

  /** Another actor keeps the object for the rest of the film. */
  export interface IHeld {
    /** Held discriminant. */
    readonly kind: "held";

    /** The object's id. */
    readonly object: string;

    /** The subject that keeps it. */
    readonly subject: string;
  }

  /** An earlier job of the actor failed, so this one never began. */
  export interface IAfter {
    /** After discriminant. */
    readonly kind: "after";

    /** Index of the first failed job. */
    readonly job: number;
  }

  /** The work a plan took. */
  export interface ICounts {
    /**
     * Legs read from the leg reader.
     *
     * @type uint
     */
    readonly legs: number;

    /**
     * Attempts to serve an actor waiting at a station: one when it asks and
     * one each time it heads the queue as a place is freed.
     *
     * @type uint
     */
    readonly checks: number;
  }
}

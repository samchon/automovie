import type {
  IAutoMovieMotionHumanOperationLength,
} from "../../command/IAutoMovieMotionHumanOperationLength";
import type {
  IAutoMovieMotionHumanSequenceTiming,
} from "../../command/IAutoMovieMotionHumanSequenceTiming";
import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionPhases } from "../../schedule/IAutoMovieMotionPhases";
import type { IAutoMovieMotionHumanQuantity } from "../authoring/IAutoMovieMotionHumanQuantity";
import type { IAutoMovieMotionHumanVariation } from "../authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionHumanPhasesAimed } from "./IAutoMovieMotionHumanPhasesAimed";
import type { IAutoMovieMotionHumanPhasesBeat } from "./IAutoMovieMotionHumanPhasesBeat";
import type { IAutoMovieMotionHumanPhasesCueTrack } from "./IAutoMovieMotionHumanPhasesCueTrack";
import type { IAutoMovieMotionHumanPhasesEntered } from "./IAutoMovieMotionHumanPhasesEntered";
import type { IAutoMovieMotionHumanPhasesFilm } from "./IAutoMovieMotionHumanPhasesFilm";
import type { IAutoMovieMotionHumanPhasesLongest } from "./IAutoMovieMotionHumanPhasesLongest";
import type { IAutoMovieMotionHumanPhasesOneFooted } from "./IAutoMovieMotionHumanPhasesOneFooted";
import type { IAutoMovieMotionHumanPhasesPaced } from "./IAutoMovieMotionHumanPhasesPaced";
import type { IAutoMovieMotionHumanPhasesPart } from "./IAutoMovieMotionHumanPhasesPart";
import type { IAutoMovieMotionHumanPhasesRanged } from "./IAutoMovieMotionHumanPhasesRanged";
import type { IAutoMovieMotionHumanPhasesReaction } from "./IAutoMovieMotionHumanPhasesReaction";
import type { IAutoMovieMotionHumanPhasesScaled } from "./IAutoMovieMotionHumanPhasesScaled";
import type { IAutoMovieMotionHumanPhasesSided } from "./IAutoMovieMotionHumanPhasesSided";
import type { IAutoMovieMotionHumanPhasesSplit } from "./IAutoMovieMotionHumanPhasesSplit";
import type { IAutoMovieMotionHumanPhasesTempo } from "./IAutoMovieMotionHumanPhasesTempo";
import type { IAutoMovieMotionHumanPhasesTransport } from "./IAutoMovieMotionHumanPhasesTransport";
import type { IAutoMovieMotionHumanPhasesUntil } from "./IAutoMovieMotionHumanPhasesUntil";

/**
 * The phases of a person's action laid out on one action clock, at the
 * performer's manner (`AutoMovieMotionHumanPhases`).
 *
 * The phases of one reach (`AutoMovieMotionHumanPhases.of`) are an optional
 * wait, the approach to the contact, a hold on it and the release back. They
 * are the clock's own phrase (`IAutoMovieMotionClock`): the approach opens at
 * `strokeStart`, the contact is `stroke` and the release opens at
 * `strokeEnd`, so a reader may name either. Named phases in order
 * (`AutoMovieMotionHumanPhases.sequenceResult`) take their own names as instants,
 * between `start` and `end`. Either may add names of its own for an instant
 * (`names`), which events, readers and cut rows accept beside the instant's.
 *
 * A length given as an aimed movement is the performer's time for a movement
 * that stops on a target of that size, and a transport the performer's time
 * for a movement in free space, both by Fitts's law at the performer's skill. The manner then
 * scales every moving phase, a timed one included, by its tempo and a `still`
 * phase (a hold) by its hold factor; a cycle span, a pinned phase and a
 * `fixed` one keep their seconds. An `action-tempo` length reads the
 * occurrence's tempo but keeps the resulting seconds under manner.
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanPhases<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> extends IAutoMovieMotionPhases<Instant> {
  /**
   * The skill ranges the phases' lengths read (an aimed or transported
   * movement's time, a declared range), which `AutoMovieMotionHumanAuthoring.act`
   * adds to the plan's `variations`; none when absent.
   */
  uses?: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/** The phases' instants, lengths and specifications. */
export namespace IAutoMovieMotionHumanPhases {
  /**
   * A boundary of one reach's phases: the action's `start`, the `approach`'s
   * opening, the `contact`, the `release`'s opening, and the action's `end`,
   * where the release has brought the hand back.
   */
  export type Instant = "start" | "approach" | "contact" | "release" | "end";

  /**
   * A phase of one reach. `ready` is the wait before it, and the phrase's
   * `strokeStart`, `stroke`, `strokeEnd` and `relax` open the approach, the
   * contact and the release.
   */
  export type ReachPhase =
    | "ready"
    | "strokeStart"
    | "approach"
    | "stroke"
    | "contact"
    | "strokeEnd"
    | "relax"
    | "release";

  /**
   * A phase's length: seconds, a movement the body times (aimed or in free
   * space, at the performer's skill), the time an operation takes, an amount at
   * a measured pace, a part of another length, the longest of several, the
   * length of whichever side acts or of an entry on one foot, a default or a
   * quantity that varies, a span of an entity's published cycle, the beat, film
   * second or marked second it ends at, or the time another action gives: a wait
   * for its event, a reaction to it or the rhythm of the one before.
   */
  export type Length =
    | IAutoMovieMotionPhases.Length
    | IAutoMovieMotionHumanPhasesEntered
    | IAutoMovieMotionHumanPhasesReaction
    | IAutoMovieMotionHumanPhasesUntil
    | IAutoMovieMotionHumanPhasesFilm
    | IAutoMovieMotionHumanPhasesLongest
    | IAutoMovieMotionHumanPhasesAimed
    | IAutoMovieMotionHumanPhasesTransport
    | IAutoMovieMotionHumanPhasesPaced
    | IAutoMovieMotionHumanPhasesPart
    | IAutoMovieMotionHumanPhasesSplit
    | IAutoMovieMotionHumanPhasesSided
    | IAutoMovieMotionHumanPhasesOneFooted
    | IAutoMovieMotionHumanQuantity
    | IAutoMovieMotionHumanOperationLength
    | IAutoMovieMotionHumanPhasesScaled
    | IAutoMovieMotionHumanPhasesBeat
    | IActionTempo
    | IParameter;

  /**
   * The seconds one of the action's own parameters gives. The reference is read
   * from the performer being timed, so a shared act can declare a partner's
   * length before that partner is planned.
   */
  export interface IParameter {
    /** Read the length from the action's parameters. */
    type: "parameter";

    /** The parameter's name; its value is a number of seconds, 0 or more. */
    name: string;
  }

  /** A nominal span scaled by the occurrence's tempo alone. */
  export interface IActionTempo {
    /** Keep the resulting duration through any manner variation. */
    type: "action-tempo";

    /**
     * Seconds at the default tempo, nonnegative.
     *
     * @minimum 0
     */
    seconds: number;
  }

  /**
   * The phases of one reach to a contact and back.
   *
   * @template Alias The names the phases add for their instants.
   */
  export interface ISpec<Alias extends string = never> {
    /** A still wait before the approach, seconds; none when absent. */
    delay?: number;

    /** The approach from the start to the contact. */
    approach: Length;

    /** How long the hand holds the contact, seconds; none when absent. */
    hold?: number;

    /** The release from the contact back; the approach's length when absent. */
    release?: Length;

    /** The performer's manner, which varies the moving phases; none when absent. */
    manner?: IAutoMovieMotionManner;

    /**
     * Names of the action's own for instants (`{ contact: "offered" }`), each
     * an event at its instant and accepted wherever the instant is; none when
     * absent.
     */
    names?: Readonly<Partial<Record<Instant, Alias>>>;
  }

  /**
   * Named phases laid end to end, at the performer's manner.
   *
   * @template Name The phases' names.
   * @template Alias The names the phases add for their instants.
   */
  export interface ISequence<
    Name extends string = string,
    Alias extends string = never,
  > extends IAutoMovieMotionPhases.ISequence<Name, IPhase<Name>> {
    /** The performer's manner, which varies the moving phases; none when absent. */
    manner?: IAutoMovieMotionManner;

    /**
     * Names of the action's own for instants, each an event at its instant
     * and accepted wherever the instant is; none when absent. List several for
     * events that happen together, such as a stroke's end and the release that
     * follows it without a wait.
     */
    names?: Readonly<
      Partial<Record<Name | "start" | "end", Alias | readonly Alias[]>>
    >;
  }

  /**
   * Progress through a span of a scalar other than time, such as a
   * handspring's arch as its hands pass from vertical to the floor's angle.
   */
  export interface IProgress {
    /** The scalar's value now. */
    value: number;

    /** The value at which progress is 0; below `to` or above it. */
    from: number;

    /** The value at which progress is 1; not equal to `from`. */
    to: number;

    /**
     * The profile across the span: minimum-jerk (at rest at both ends) or
     * linear; minimum-jerk when absent.
     */
    shape?: "minimum-jerk" | "linear";
  }

  /**
   * One named phase of a person's sequence.
   *
   * @template Name The phase's name.
   */
  export interface IPhase<
    Name extends string = string,
  > extends IAutoMovieMotionPhases.IPhase<Name, Length> {
    /**
     * Use the manner's hold factor for a wait or hold. Moving phases use
     * its tempo by default. An intrinsically fixed length stays fixed.
     */
    still?: boolean;

    /**
     * Whether the phase keeps its authored length with no manner draw while
     * it moves (an author-timed or partner-matched phase, as a carried
     * person's lift); varied by the manner when absent. A cycle span is always
     * fixed.
     */
    fixed?: boolean;
  }

  /** Where beats come from. */
  export type IBeatSource =
    | IAutoMovieMotionHumanPhasesTempo
    | IAutoMovieMotionHumanPhasesCueTrack;

  /** A repeating beat window bounded by its silent lead-in and its beat cue. */
  export interface IBeatWindow {
    /** The lead-in opens. */
    leave: string;

    /** The beat cue. */
    time: string;
  }

  /** A music clock (`AutoMovieMotionHumanPhases.beats`). */
  export interface IBeats {
    /** Where the beats come from. */
    source: IBeatSource;

    /**
     * Beats in a bar, at least 1; 4 when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    meter?: number;

    /** The accented beats of a bar, from 1; the first when absent. */
    accents?: readonly number[];

    /**
     * How many beats are read, at least 1.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;
  }

  /** A prepared sequence of beat windows on the action clock. */
  export interface IBeatSequence {
    /** The action clock and beat cues. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** The consecutive beat windows. */
    windows: readonly IBeatWindow[];
  }

  /** Beat windows and the clock that times them. */
  export interface IBeatSequenceTiming {
    /** The clock to declare, naming every lead-in and beat. */
    timing: IAutoMovieMotionHumanSequenceTiming<string, string>;

    /** The consecutive beat windows. */
    windows: readonly IBeatWindow[];
  }

  /** A beat sequence with a lead-in for every beat and a final hold. */
  export interface IBeatSequenceSpec {
    /** The cue source. Without a cue source, use the tempo's own beats. */
    source?: IAutoMovieMotionHumanPhasesCueTrack;

    /** The tempo in beats per minute and the fallback for a lone beat's tail. */
    bpm: number;

    /**
     * How many beats to place, at least one.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * The last share of the preceding interval that each lead-in occupies.
     *
     * @minimum 0
     * @maximum 1
     */
    lead: number;

    /** An additional cue at the last beat, when provided. */
    finish?: string;
  }

  /** One leg of a repeating set of authored keys. */
  export interface IRepeatedStep<Value> {
    /** The departure cue stem, suffixed with the repetition. */
    leave: string;

    /** The arrival cue stem, suffixed with the repetition. */
    arrive: string;

    /**
     * The seconds until arrival, or a range read at the performer's skill. A
     * range is drawn again for each repetition, so each repetition takes its
     * own trial of the declared scatter.
     */
    seconds: number | IAutoMovieMotionHumanPhasesRanged;

    /** The value reached at arrival and kept across any hold. */
    key: Value;

    /**
     * The arrival hold in seconds, zero when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /**
     * Whether the leg keeps its authored seconds with no manner draw while it
     * moves, as `IPhase.fixed` does (a flight, whose length the body's launch
     * fixes); varied by the manner when absent.
     */
    fixed?: boolean;
  }

  /** The authored bookends and repeatable legs of a keyed sequence. */
  export interface IRepeatedSpec<Value> {
    /** First phase. */
    enter: IPhase<string>;

    /** The key reached as the first phase's movement finishes, if any. */
    first?: Value;

    /** The ordered legs, including any zero-travel hold. */
    steps: readonly [IRepeatedStep<Value>, ...IRepeatedStep<Value>[]];

    /**
     * Whole repetitions of the legs, at least one.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * An override in seconds for holds on legs with zero travel time.
     *
     * @minimum 0
     */
    hold?: number;

    /** Optional return movement after the entire sequence. */
    release?: IPhase<string>;

    /**
     * Final instant. As a phase, its length is a settle after the return —
     * mark it `still` — so a foot that lands as the release ends bears on
     * the instants the settle leaves; as a bare name the sequence closes
     * right after the return.
     */
    end: string | IPhase<string>;

    /** The value reached at the final instant after the return, if any. */
    last?: Value;

    /** Optional performance manner. */
    manner?: IAutoMovieMotionManner;
  }

  /** A repeated phase sequence and its strictly advancing keys. */
  export interface IRepeated<Value> {
    /** The clock for all departure, arrival and bookend cues. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** Keys that advance from their preceding authored instant. */
    keys: readonly IRepeatedKey<Value>[];
  }

  /** Repeated legs, as a clock and the keys on it. */
  export interface IRepeatedTiming<Value> {
    /** The clock to declare, naming every departure, arrival and bookend. */
    timing: IAutoMovieMotionHumanSequenceTiming<string>;

    /** Keys in order. A leg without travel adds no key at its arrival. */
    keys: readonly IRepeatedKey<Value>[];
  }

  /** An authored value at a named key of the repeated sequence. */
  export interface IRepeatedKey<Value> {
    /** The cue at which the sequence reaches the value. */
    time: string;

    /** The value at the cue. */
    value: Value;
  }

  /** A limited opening span and the rest of its nominal duration. */
  export interface IFittedDuration {
    /** The opening in seconds, limited by the total. */
    opening: number;

    /** Seconds after the requested opening, bounded by the minimum. */
    remaining: number;
  }
}

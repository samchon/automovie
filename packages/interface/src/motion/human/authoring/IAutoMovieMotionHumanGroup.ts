import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionTarget } from "../../target/IAutoMovieMotionTarget";
import type { IAutoMovieSteerCrowd } from "../../trajectory/IAutoMovieSteerCrowd";
import type { IAutoMovieMotionHumanCueTrack } from "../performance/IAutoMovieMotionHumanCueTrack";
import type { IAutoMovieMotionHumanEnsemble } from "../performance/IAutoMovieMotionHumanEnsemble";
import type { IAutoMovieMotionHumanFormation } from "../templates/interaction/IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanQueueAdvance } from "../templates/interaction/IAutoMovieMotionHumanQueueAdvance";
import type { IAutoMovieMotionHumanResponse } from "../templates/interaction/IAutoMovieMotionHumanResponse";
import type { IAutoMovieMotionHumanObstacle } from "../templates/locomotion/IAutoMovieMotionHumanObstacle";

/**
 * Contracts of the commands that move many people (`AutoMovieMotionHumanGroup`).
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export namespace IAutoMovieMotionHumanGroup {
  /** A performer's grounded response to a shared cue. */
  export interface IReaction {
    /** The person, prop or world point the performer continues watching. */
    target: IAutoMovieMotionTarget;

    /** The response to show before the performer settles. */
    reaction: "cheer" | "deject" | "startle" | "brace" | "applaud";
  }

  /** A member's place in a moving formation. */
  export interface IStationProps {
    /** The group, as the performance's `performers` states it. */
    ensemble: IAutoMovieMotionHumanEnsemble.IInput;

    /**
     * The member's index in the group, from 0.
     *
     * @minimum 0
     * @multipleOf 1
     */
    member: number;

    /** The formation kept; the group's own when absent. */
    formation?: IAutoMovieMotionHumanFormation;

    /** The film second the station is kept until; to the end when absent. */
    end?: number;
  }

  /** Members walking or running to goals around one another. */
  export interface ICrowd {
    /** The group, as the performance's `performers` states it. */
    ensemble: IAutoMovieMotionHumanEnsemble.IInput;

    /** Each member's goals in order, world metres, by member index. */
    goals: readonly (readonly IAutoMovieVector3[])[];

    /** The gait. */
    gait: "walk" | "run";

    /** The film second the group sets out. */
    start: number;

    /** The film second the steering ends, after `start`. */
    end: number;

    /** When each member sets out after `start`; `reaction` when absent. */
    latency?: IAutoMovieMotionHumanResponse.Latency;

    /**
     * How a panicking crowd's overlapping shoulders press and rub, and the speed
     * they want; the crowd is calm when absent. A panicking crowd has no
     * `groups`.
     */
    panic?: IAutoMovieSteerCrowd.IPanic;

    /** Fixed obstacles steered around; none when absent. */
    obstacles?: readonly IAutoMovieMotionHumanObstacle[];

    /** Disjoint groups that retain their world offsets and follow the first member's goals. */
    groups?: readonly IAutoMovieMotionHumanEnsemble.IGroup[];
  }

  /** A queue whose head leaves and whose others step up. */
  export interface IQueue {
    /**
     * The group, as the performance's `performers` states it, queued in member
     * order from the head.
     */
    ensemble: IAutoMovieMotionHumanEnsemble.IInput;

    /** Where the head goes, world metres. */
    exit: IAutoMovieVector3;

    /**
     * When the head leaves: a film second, or the instant of a cue track of the
     * performance that releases the head, such as a compiled agenda's station
     * releases (`IAutoMovieMotionAgendaPlan.releases`, event `release`, index
     * `k` for the `k`-th actor served).
     */
    time: number | IAutoMovieMotionHumanQueueAdvance.IOn;

    /** Seconds each member waits after the one ahead leaves; 0 when absent. */
    delay?: number;
  }

  /** A wave of raised bodies passing through a seated crowd. */
  export interface IWave {
    /** The group, as the performance's `performers` states it, in its seats. */
    ensemble: IAutoMovieMotionHumanEnsemble.IInput;

    /** Where the wave starts, world metres. */
    from: IAutoMovieVector3;

    /** The way it travels through the seats, world; normalized. */
    direction: IAutoMovieVector3;

    /** The film second it starts. */
    time: number;

    /** Metres per second; 12 when absent (Farkas, Helbing and Vicsek 2002). */
    speed?: number;

    /** The wave's width, metres; 9 when absent (Farkas et al. 2002). */
    width?: number;
  }

  /** One member's part of a wave. */
  export interface IRaised {
    /** The member's index. */
    member: number;

    /**
     * The wave over the member's seat, as a cue track: `rise` when they start to
     * rise, `peak` when they are raised highest and `down` when they are back
     * down.
     */
    passing: IAutoMovieMotionHumanCueTrack.IPassing;
  }

  /** Hand clapping that falls into step and out of it. */
  export interface IApplause {
    /** The group, as the performance's `performers` states it. */
    ensemble: IAutoMovieMotionHumanEnsemble.IInput;

    /** The film second the first member claps. */
    start: number;

    /** The film second the last member stops. */
    end: number;

    /**
     * How far the claps fall into step, from 0, each alone, to 1, all on one
     * beat; 0 when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    sync?: number;
  }

  /** One member's claps. */
  export interface IClaps {
    /** The member's index. */
    member: number;

    /** The member's claps, as a cue track with a `beat` at each. */
    claps: IAutoMovieMotionHumanCueTrack.IPulse;
  }
}

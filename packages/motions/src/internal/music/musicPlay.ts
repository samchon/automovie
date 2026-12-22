import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { supportedPlay } from "../play/supportedPlay";

/** One act played to a music clock over the posture the performer is in, with the body moving to the beat. */
export function musicPlay(props: musicPlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, music, clock, held, base, work } = props;
  return supportedPlay({
    ...(music.manner === undefined ? {} : { manner: music.manner }),
    name,
    phases: clock.phases,
    base: AutoMovieMotionHumanBase.entered({
      require: {
        ...(base === undefined ? {} : { base }),
        ...(held.length === 0 ? {} : { held }),
      },
    }),
    work: [
      ...Groove.over({
        beats: clock.windows,
        moves: music.moves ?? props.moves,
        ...(music.energy === undefined ? {} : { energy: music.energy }),
      }),
      ...work,
    ],
    decisive: "beat.1",
  });
}

/** Companion types of {@link musicPlay}. */
export namespace musicPlay {
  /** The other hand or foot. */
  export function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "left" ? "right" : "left";
  }

  /** The music and how much the body goes with it. */
  export interface IMusic extends IAutoMovieMotionHumanTemplateParams {
    /**
     * Beats per minute.
     *
     * @exclusiveMinimum 0
     */
    bpm: number;

    /** The published beats to play on; an even tempo when absent. */
    lock?: IAutoMovieMotionHumanDance.ILock;

    /** Seconds to come into playing position. A cue track gives its own wait instead. */
    opening: number;

    /** Seconds to come out of it. */
    release: number;

    /** What the body does on the beat; the usual moves of the instrument when absent. */
    moves?: readonly Groove.IMove[];

    /** How much of the moves is shown, from 0 to 1; all of it when absent. */
    energy?: number;
  }

  export interface IProps {
    readonly name: string;
    readonly music: IMusic;
    readonly clock: Groove.ITimed;
    readonly held: NonNullable<IAutoMovieMotionHumanBase.IEntryRequirement["held"]>;

    /** The posture to enter with; any when absent. */
    readonly base?: "seated" | "standing";

    /** The moves where the author names none. */
    readonly moves: readonly Groove.IMove[];

    readonly work: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}

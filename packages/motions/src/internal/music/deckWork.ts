import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import type { IConsoleWork } from "./IConsoleWork";
import type { ISungPassage } from "./ISungPassage";

/** What the hands, the joints of a two-deck console and the body do in one named stage of a mix. */
export function deckWork(props: deckWork.IProps): IConsoleWork {
  const { stage, beats, travels, poses, headphones } = props;
  // A record or a fader goes away and comes back, from the second beat to the last one.
  const shuttle = (
    travel: number,
    every: number,
  ): readonly IConsoleWork.IKey[] =>
    Array.from({ length: (beats - 2) / every + 1 }, (_, n) => ({
      beat: 2 + n * every,
      travel: n % 2 === 0 ? 0 : travel,
    }));
  switch (stage) {
    case "cue":
      return {
        hands: {
          right: { site: "rightPlatter" },
          left: headphones === undefined
            ? { touch: { type: "site", site: "earLeft" } }
            : {
              site: "leftCup", prop: headphones,
              lifted: { via: "leftEarSeat", to: { type: "site", site: "earLeft" } },
              place: {
                via: "neckWear",
                target: {
                  type: "wear", on: { type: "site", site: "nape" },
                  // Where it hung before, seen from the neck.
                  seat: { type: "kept", of: { type: "site", entity: headphones, site: "neckWear" }, from: NECK, to: NECK },
                },
              },
            },
        },
        joints: { rightPlatter: shuttle(travels.nudge, 1) },
        body: { angles: poses.ear },
      };
    case "scratch":
      return {
        hands: { right: { site: "rightPlatter" }, left: { site: "crossfader" } },
        joints: {
          rightPlatter: shuttle(travels.scratch, 0.25),
          crossfader: shuttle(travels.crossfader, 0.5),
        },
      };
    case "eqBuild": {
      const full: number = beats - 0.25;
      const build = (travel: number): readonly IConsoleWork.IKey[] => [
        { beat: 2, travel: 0 },
        { beat: full, travel, stop: true },
        { beat: beats, travel: 0 },
      ];
      return {
        hands: {
          left: { site: "eqLowRight" },
          right: { site: "channelFaderRight" },
        },
        joints: {
          eqLowRight: build(travels.knob),
          channelFaderRight: build(travels.fader),
        },
        body: { lean: poses.build, there: full },
      };
    }
    case "dropHype":
      return {
        hands: { left: { site: "crossfader" }, right: { palms: poses.raised } },
        joints: {
          crossfader: [
            { beat: 2, travel: 0 },
            { beat: 2.5, travel: travels.crossfader, stop: true },
            { beat: beats - 0.5, travel: travels.crossfader, stop: true },
            { beat: beats, travel: 0 },
          ],
        },
        moves: poses.drop,
      };
  }
}

const NECK: IAutoMovieMotionFrameTarget = { type: "link", link: "neck" };

/** Companion types of {@link deckWork}. */
export namespace deckWork {
  /** What a disc jockey does over some bars. */
  export type Stage = "cue" | "scratch" | "eqBuild" | "dropHype";

  /** How far the parts of the deck go. */
  export interface ITravels {
    /** Degrees the record goes to and fro under the hand in a scratch. */
    readonly scratch: number;

    /** Degrees it is nudged while it is cued. */
    readonly nudge: number;

    /** Metres the crossfader goes across. */
    readonly crossfader: number;

    /** Metres the channel fader comes up in a build. */
    readonly fader: number;

    /** Degrees the low knob is turned down in a build; it is back on the drop. */
    readonly knob: number;
  }

  /** How the body goes with the stages. */
  export interface IPoses {
    /** How the neck and the head bow to the hand at the left ear while cueing, in added clinical degrees. */
    readonly ear: IAutoMovieMotionHumanPose.Angles;

    /** Degrees the trunk leans over the deck at the height of a build. */
    readonly build: number;

    /** Where the right palm is on each half beat of a drop, read over and over, from its shoulder in forearm lengths. */
    readonly raised: readonly ISungPassage["palm"][];

    /** What moves on the beat of a drop, over the moves of the whole mix. */
    readonly drop: readonly Groove.IMove[];
  }

  export interface IProps {
    readonly stage: Stage;

    /** Beats of the stage, an even number of at least 4. */
    readonly beats: number;
    readonly travels: ITravels;
    readonly poses: IPoses;

    /** The headphones round the neck, with the sites `leftCup`, `leftEarSeat` and `neckWear`; none when absent. */
    readonly headphones: string | undefined;
  }
}

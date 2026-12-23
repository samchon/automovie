import type {
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanFaceAct as FaceAct } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanHand as Hand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose as Pose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { handPlace } from "../gesture/handPlace";
import { besideSole } from "../play/besideSole";
import { supportedPlay } from "../play/supportedPlay";
import type { IDanceRoutine } from "./IDanceRoutine";

/** Dance a routine over and over for some bars, each part at its place in the music. */
export function dancePlay(props: dancePlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, music, routine, more } = props;
  const clock = Groove.clock({ ...music, count: music.bars * (music.meter ?? 4), parts: 4 });
  const { at, total } = clock;
  // Every repetition of a row, as far as it still ends inside the music.
  const each = <Row extends { readonly at: number }>(
    rows: readonly Row[] | undefined, length: (row: Row) => number,
  ): readonly { row: Row; from: number }[] =>
    Array.from({ length: Math.ceil(clock.windows.length / routine.beats) }, (_, n) =>
      (rows ?? []).map((row) => ({ row, from: row.at + n * routine.beats * 4 })))
      .flat()
      .filter(({ row, from }) => from + length(row) <= total);
  const steps = each(routine.steps, () => 0);
  const hands = each(routine.hands, ({ at: start, until }) => until - start);
  return supportedPlay({
    ...(music.manner === undefined ? {} : { manner: music.manner }),
    name,
    phases: clock.phases,
    base: routine.steps === undefined ? Base.entered() : Base.footwork<string>({
      start: "start", end: "end",
      steps: steps.map(({ row, from }) => ({
        side: row.side, leave: at(from - 2), time: at(from), point: "ball", kept: true,
        target: besideSole(row.side, row.out, row.ahead),
      })),
      ...(routine.lift === undefined ? {} : { lift: { stature: routine.lift } }),
    }),
    work: [
      ...Groove.over({
        beats: clock.windows, moves: routine.moves,
        ...(music.energy === undefined ? {} : { energy: music.energy }),
      }),
      ...(["left", "right"] as const).flatMap((side): readonly IAutoMovieMotionHumanOperand<string>[] => {
        const own = hands.filter(({ row }) => row.side === side);
        return own.length === 0 ? [] : [
          Reach.arm<string>({
            side, back: "end",
            stages: own.map(({ row, from }): IAutoMovieMotionHumanReach.IStage<string> => ({
              type: "goal", start: at(from), end: at(from + row.until - row.at),
              goal: { effector: { type: "hand", side }, target: handPlace(side, row.place), align: "frame" },
            })),
          }),
          ...own.flatMap(({ row, from }) => row.emblem === undefined ? [] : [Hand.emblem<string>({
            side, emblem: row.emblem, start: at(from - 2), form: at(from),
            release: at(from + row.until - row.at), back: at(from + row.until - row.at + 1),
          })]),
        ];
      }),
      ...each(routine.waves, ({ chain }) => chain.length).flatMap(({ row, from }) =>
        row.chain.map((angles, joint) => Pose.add<string>({
          angles, start: at(from + joint - 1), end: at(from + joint + 1),
          rise: { start: at(from + joint - 1), end: at(from + joint) },
          fall: { start: at(from + joint), end: at(from + joint + 1) },
        }))),
      ...(routine.face === undefined ? [] : [FaceAct.express<string>({
        target: routine.face, intensity: 1, onset: "start", hold: "beat.1", offset: clock.last, end: "end",
      })]),
      ...(more?.(clock) ?? []),
    ],
    decisive: "beat.1",
  });
}

/** Companion types of {@link dancePlay}. */
export namespace dancePlay {
  /** The music a dance is done to. */
  export interface IMusic extends IAutoMovieMotionHumanTemplateParams {
    /**
     * Beats per minute.
     *
     * @exclusiveMinimum 0
     */
    bpm: number;

    /** How many bars. */
    bars: number;

    /** Beats of a bar; 4 when absent. */
    meter?: number;

    /** How large the moves are, from 0 to 1; at their full size when absent. */
    energy?: number;

    /** The published beats to dance on; an even tempo when absent. */
    lock?: IAutoMovieMotionHumanDance.ILock;

    /** Seconds to come into the dance. Leave it out with `release` for a dance played over and over. */
    opening?: number;

    /** Seconds to come out of it. */
    release?: number;
  }

  export interface IProps {
    readonly name: string;
    readonly music: IMusic;
    readonly routine: IDanceRoutine;

    /** What else is done on the same clock. */
    readonly more?: (clock: Groove.ITimed) => readonly IAutoMovieMotionHumanOperand<string>[];
  }
}

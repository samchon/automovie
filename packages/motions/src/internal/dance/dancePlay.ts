import type {
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanFaceAct as FaceAct } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanFoot as Foot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand as Hand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose as Pose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { handPlace } from "../gesture/handPlace";
import { besideSole } from "../play/besideSole";
import { supportedPlay } from "../play/supportedPlay";
import type { IDanceRoutine } from "./IDanceRoutine";

/**
 * Dance a routine over and over for some bars, each part at its place in the music.
 *
 * Every repetition is danced whole. Music that ends inside one leaves its last steps no
 * time, which the compiler refuses.
 */
export function dancePlay(props: dancePlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, music, routine } = props;
  const clock = Groove.clock({ ...music, count: music.bars * (music.meter ?? 4), parts: 4 });
  const { at } = clock;
  // Every repetition of a row.
  const each = <Row extends { readonly at: number }>(
    rows: readonly Row[] | undefined,
  ): readonly { row: Row; from: number }[] =>
    Array.from({ length: Math.ceil(clock.windows.length / routine.beats) }, (_, n) =>
      (rows ?? []).map((row) => ({ row, from: row.at + n * routine.beats * 4 })))
      .flat();
  const steps = each(routine.steps);
  const hands = each(routine.hands);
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
      ...each(routine.waves).flatMap(({ row, from }) =>
        row.chain.map((angles, joint) => Pose.add<string>({
          angles, start: at(from + joint - 1), end: at(from + joint + 1),
          rise: { start: at(from + joint - 1), end: at(from + joint) },
          fall: { start: at(from + joint), end: at(from + joint + 1) },
        }))),
      ...(routine.face === undefined ? [] : [FaceAct.express<string>({
        target: routine.face, intensity: 1, onset: "start", hold: "beat.1", offset: clock.last, end: "end",
      })]),
      ...(routine.taps ?? []).flatMap((tap) => tapped(tap, clock)),
    ],
    decisive: "beat.1",
  });
}

/** What goes up in the half beat ahead of every beat and is down on it. */
function tapped(
  { part, side, degrees }: IDanceRoutine.ITap, { at, windows, last }: Groove.ITimed,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  const taps = windows.map((_, beat) => ({ start: at(beat * 4 - 2), up: at(beat * 4 - 1), down: at(beat * 4) }));
  if (part === "foot")
    return [Foot.plant<string>({
      side, point: "heel", start: "start", end: "end", fall: 0,
      turns: taps.flatMap(({ start, up, down }) => [{ time: start }, { time: up, rise: degrees }, { time: down }])
        .concat({ time: last }),
    })];
  return taps.map(({ start, up, down }) => Pose.add<string>({
    angles: side === "left" ? { leftIndexProximal: [-degrees, 0, 0] } : { rightIndexProximal: [-degrees, 0, 0] },
    start, end: down, rise: { start, end: up }, fall: { start: up, end: down },
  }));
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
  }
}

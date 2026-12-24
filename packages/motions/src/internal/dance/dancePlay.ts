import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanFoot as Foot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand as Hand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose as Pose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { handPlace } from "../gesture/handPlace";
import { besideSole } from "../play/besideSole";
import { supportedPlay } from "../play/supportedPlay";
import type { IDanceRoutine } from "./IDanceRoutine";
import { danceEnding } from "./danceEnding";
import { danceFace } from "./danceFace";

/**
 * Dance a routine over and over for some bars, each part at its place in the music.
 *
 * Every repetition is danced whole. Where the music stops inside one, the author's `ending`
 * says what becomes of it, and the compiler refuses a dance without one.
 */
export function dancePlay(props: dancePlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, music, routine } = props;
  const count: number = music.bars * (music.meter ?? 4);
  const times: number = Math.ceil(count / routine.beats);
  const whole: number = times * routine.beats;
  // The last thing of a repetition is over by this part of it.
  const over: number = Math.max(
    0,
    ...(routine.steps ?? []).map((row) => row.at),
    ...(routine.hands ?? []).map((row) => row.until),
    ...(routine.waves ?? []).map((row) => row.at + row.chain.length),
  );
  const { clock, cropped, closes, refused } = danceEnding({
    music,
    count,
    whole,
    stopped: whole !== count && (whole - routine.beats) * 4 + over > count * 4 - 2,
  });
  const { at, total } = clock;
  // Every repetition of a row, as far as the row is over within the dance.
  const each = <Row extends { readonly at: number }>(
    rows: readonly Row[] | undefined, lasts: (row: Row) => number,
  ): readonly { row: Row; from: number }[] =>
    Array.from({ length: times }, (_, n) => (rows ?? []).map((row) => ({ row, from: row.at + n * routine.beats * 4 })))
      .flat()
      .filter(({ row, from }) => !cropped || from + lasts(row) <= total);
  const steps = each(routine.steps, () => 0);
  // A place kept until the routine starts again is left as the music is over.
  const hands = each(routine.hands, (row) => row.until - row.at)
    .map(({ row, from }) => ({ row, from, until: Math.min(from + row.until - row.at, total) }));
  const landed = closes ? steps[steps.length - 1] : undefined;
  return supportedPlay({
    ...(music.manner === undefined ? {} : { manner: music.manner }),
    name,
    phases: clock.phases,
    base: routine.steps === undefined ? Base.entered() : Base.footwork<string>({
      start: "start", end: "end",
      steps: steps.map((
        { row, from },
      ): IAutoMovieMotionHumanBase.IFootfall<string> => ({
        side: row.side, leave: at(from - 2), time: at(from), point: "ball", kept: true,
        target: besideSole(row.side, row.out, row.ahead),
      })).concat(landed === undefined ? [] : [closed(landed, clock)]),
      ...(routine.lift === undefined ? {} : { lift: { stature: routine.lift } }),
    }),
    work: [
      ...Groove.over({
        beats: clock.windows, moves: routine.moves,
        ...(music.energy === undefined ? {} : { energy: music.energy }),
      }),
      ...(["left", "right"] as const).flatMap((
        side,
      ): readonly IAutoMovieMotionHumanOperand<string>[] => {
        const own = hands.filter(({ row }) => row.side === side);
        return own.length === 0 ? [] : [
          Reach.arm<string>({
            side, back: "end",
            stages: own.map((
              { row, from, until },
            ): IAutoMovieMotionHumanReach.IStage<string> => ({
              type: "goal", start: at(from), end: at(until),
              goal: { effector: { type: "hand", side }, target: handPlace(side, row.place), align: "frame" },
            })),
          }),
          ...own.flatMap(({ row, from, until }) => row.emblem === undefined ? [] : [Hand.emblem<string>({
            side, emblem: row.emblem, start: at(from - 2), form: at(from),
            release: at(until), back: until < total ? at(until + 1) : "end",
          })]),
        ];
      }),
      ...each(routine.waves, (row) => row.chain.length).flatMap((
        { row, from },
      ) =>
        row.chain.map((angles, joint) => Pose.add<string>({
          angles, start: at(from + joint - 1), end: at(from + joint + 1),
          rise: { start: at(from + joint - 1), end: at(from + joint) },
          fall: { start: at(from + joint), end: at(from + joint + 1) },
        }))),
      ...(routine.face === undefined ? [] : [danceFace(routine.face, clock)]),
      ...(routine.taps ?? []).flatMap((tap) => tapped(tap, clock)),
      ...refused,
    ],
    decisive: "beat.1",
  });
}

/** The other foot comes beside the one that has landed last. */
function closed(
  { row: { side, out, ahead }, from }: { readonly row: IDanceRoutine.IStep; readonly from: number }, { at, total, last }: Groove.ITimed,
): IAutoMovieMotionHumanBase.IFootfall<string> {
  const { leave, time } = danceEnding.closing(from, 2, total);
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return {
    side: other,
    leave: leave === undefined ? last : at(leave),
    time: time === undefined ? "end" : at(time),
    point: "ball",
    kept: true,
    stay: danceEnding.STANDS,
    target: besideSole(other, -out, ahead),
  };
}

/** What goes up in the half beat ahead of every beat and is down on it. */
function tapped(
  { part, side, degrees }: IDanceRoutine.ITap, { at, windows, last }: Groove.ITimed,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  const taps = windows.map((_, beat) => ({
    start: at(beat * 4 - 2),
    up: at(beat * 4 - 1),
    down: at(beat * 4),
  }));
  if (part === "foot")
    return [Foot.plant<string>({
      side, point: "heel", start: "start", end: "end", fall: 0,
      turns: taps.flatMap(({ start, up, down }) => [{ time: start }, { time: up, rise: degrees }, { time: down }])
        .concat({ time: last }),
    })];
  return taps.map(({ start, up, down }) =>
    Pose.add<string>({
      angles: side === "left"
        ? { leftIndexProximal: [-degrees, 0, 0] }
        : { rightIndexProximal: [-degrees, 0, 0] },
      start,
      end: down,
      rise: { start, end: up },
      fall: { start: up, end: down },
    }),
  );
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

    /**
     * What becomes of a routine or a figure that the music or the scene stops in. Such a
     * dance is refused when absent, and one that comes out even needs none.
     */
    ending?: danceEnding.Ending;
  }

  export interface IProps {
    readonly name: string;
    readonly music: IMusic;
    readonly routine: IDanceRoutine;
  }
}

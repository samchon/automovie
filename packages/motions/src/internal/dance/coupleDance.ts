import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanClearance as Clearance } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanFoot as Foot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanLook as Look } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanMeeting as Meeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { handPlace } from "../gesture/handPlace";
import { contactPlay } from "../play/contactPlay";
import { supportedPlay } from "../play/supportedPlay";
import type { ICoupleFigure } from "./ICoupleFigure";
import { coupleSteps } from "./coupleSteps";
import type { dancePlay } from "./dancePlay";

type Operand = IAutoMovieMotionHumanOperand<string>;
type Hold = IAutoMovieMotionHumanMeeting.ILinkHold<string>;

/**
 * Dance figures one after another, the leader and the follower each on their own feet
 * around the same place.
 *
 * The figures are repeated in the order given until the music is over, each of them whole.
 * Music that ends inside a figure leaves its last steps no time, which the compiler
 * refuses.
 *
 * @returns The leader's part, and the follower's when there is one.
 */
export function coupleDance(props: coupleDance.IProps): readonly IAutoMovieMotionHumanPlay[] {
  const { name, music, style, leader, follower } = props;
  const count: number = music.bars * style.meter;
  const clock = Groove.clock({ ...music, count, parts: 4 });
  const { at, windows, last } = clock;

  const danced: { figure: ICoupleFigure; from: number }[] = [];
  for (let from = 0, index = 0; from < count; ++index) {
    const figure: ICoupleFigure | undefined = props.figures[index % props.figures.length];
    if (figure === undefined) break;
    danced.push({ figure, from });
    from += figure.beats;
  }
  // A hold changes half a beat ahead of the figure that needs it.
  const holds: { hold: ICoupleFigure["hold"]; start: string; end: string }[] = [];
  for (const { figure: { hold }, from } of danced) {
    const before = holds.at(-1);
    if (before?.hold === hold) continue;
    if (before !== undefined) before.end = at(from * 4 - 2);
    holds.push({ hold, start: at(from * 4 - 2), end: last });
  }

  function linked(role: coupleDance.Role, partner: string): Operand {
    const lead: boolean = role === "lead";
    // The follower's body carries the joined hands, whoever's arm it is.
    const entity = lead ? { entity: partner } : {};
    const person = lead ? { person: partner } : {};
    const beside: IAutoMovieMotionFrameTarget = {
      type: "proportional", of: { type: "link", ...entity, link: "chest" }, axes: "heading",
      x: { ...person, shares: { shoulderHalfWidth: -1, forearm: -style.reach.out } },
      y: { ...person, from: { type: "site", ...entity, site: "shoulderRight" }, shares: { forearm: style.reach.up } },
      z: { ...person, shares: { forearm: style.reach.ahead } },
    };
    const above: IAutoMovieMotionFrameTarget = {
      // The crown faces up and so has no heading; the hands stay as they are while she turns.
      type: "proportional", of: { type: "site", ...entity, site: "crown" }, axes: "world",
      y: { ...person, shares: { forearm: style.arch } },
    };
    return Meeting.link<string>({
      // Both step on their own: a follower of a link would walk after the leader's steps.
      role: "lead", partner, start: at(-2), end: last,
      holds: holds.flatMap(({ hold, start, end }): readonly Hold[] => [
        {
          kind: "grip", start, end,
          effector: { type: "hand", side: lead ? "left" : "right" },
          on: { type: "site", entity: partner, site: lead ? "palmRight" : "palmLeft" },
          ...(hold === "closed" ? { at: beside } : {}),
          ...(hold === "arch" ? { at: above, freedom: { type: "sphere", normal: { x: 0, y: 1, z: 0 } } } : {}),
        },
        ...(hold === "closed"
          ? [{
            kind: "bear" as const, start, end,
            effector: { type: "hand" as const, side: lead ? "right" as const : "left" as const },
            on: { type: "site" as const, entity: partner, site: lead ? "backLeft" as const : "shoulderRight" as const },
          }]
          : []),
      ]),
    });
  }

  function part(role: coupleDance.Role, partner: string | undefined, cast?: contactPlay.Cast): IAutoMovieMotionHumanPlay {
    const falls = coupleSteps({
      role, leader: leader.performer, floor: props.floor, figures: danced.map(({ figure }) => figure),
      stance: { ...style.stance, gapMetres: props.gapMetres }, swing: style.swing,
    });
    return supportedPlay({
      name, phases: clock.phases, decisive: "beat.1",
      ...(music.manner === undefined ? {} : { manner: music.manner }),
      ...(cast === undefined ? {} : { cast }),
      base: Base.footwork<string>({
        start: "start", end: "end", lift: { stature: style.lift },
        steps: falls.map(({ side, leave, time, point, target, stay }, index): IAutoMovieMotionHumanBase.IFootfall<string> => ({
          side, point, target, ...(stay === undefined ? {} : { stay }),
          leave: leave === undefined ? last : at(leave), time: time === undefined ? "end" : at(time),
          // The foot that landed on its heel rolls over its ball on the way out.
          ...(falls.slice(0, index).filter((fall) => fall.side === side).at(-1)?.point === "heel" ? { forefoot: true } : {}),
        })),
      }),
      work: [
        ...Groove.over({
          beats: windows, moves: style.moves[role],
          ...(music.energy === undefined ? {} : { energy: music.energy }),
        }),
        ...(style.heels === undefined ? [] : risen(falls, style.heels, style.meter * 4, music.bars, clock)),
        ...(partner === undefined
          ? (["left", "right"] as const).map((side) => Reach.arm<string>({
            side, back: "end",
            stages: [{
              type: "goal", start: at(-2), end: last,
              goal: { effector: { type: "hand", side }, target: handPlace(side, style.alone[side]), align: "frame" },
            }],
          }))
          : [
            linked(role, partner),
            Clearance.keep<string>({
              regions: ["soleLeft", "soleRight", "shinLeft", "shinRight"],
              obstacle: { type: "entity", entity: partner }, start: at(-2), end: last,
            }),
            ...(role === "follow" ? danced.flatMap(({ figure, from }) => spots(figure, from, partner, at)) : []),
          ]),
      ],
    });
  }

  if (follower === undefined) return [part("lead", undefined)];
  const participants = contactPlay.roles({ leader, follower });
  return [
    part("lead", follower.performer, { role: "leader", participants }),
    part("follow", leader.performer, { role: "follower", participants }),
  ];
}

/** The heels of the feet that stand, each through the rows of the bars it stands in. */
function risen(
  falls: readonly coupleSteps.IFall[], heels: readonly coupleDance.IHeels[], bar: number, bars: number, clock: Groove.ITimed,
): readonly Operand[] {
  const rows = Array.from({ length: bars }, (_, n) => heels.map((row) => ({ ...row, at: n * bar + row.at }))).flat();
  return falls.flatMap(({ side, time, point, target }, index) => {
    if (time === undefined || point === "heel") return [];
    const until: number = falls.slice(index + 1).find((fall) => fall.side === side)?.leave ?? clock.total;
    return [Foot.plant<string>({
      side, target, point, start: clock.at(time), end: clock.at(until), fall: 0,
      turns: rows.filter((row) => row.at >= time && row.at <= until)
        .map((row) => ({ time: clock.at(row.at), rise: row.degrees })),
    })];
  });
}

/** The eyes stay on the partner as a turn begins and are back there before the body is. */
function spots(
  { hold, steps }: ICoupleFigure, from: number, partner: string, at: (part: number) => string,
): readonly Operand[] {
  const [first, ...others] = steps;
  const [near, home] = others.slice(-2);
  if (hold !== "arch" || first === undefined || near === undefined || home === undefined) return [];
  const beat = (row: ICoupleFigure.IStep): string => at((from + row.at) * 4);
  return [{ start: at(from * 4 - 2), end: beat(first) }, { start: beat(near), end: beat(home) }].map((window) =>
    Look.at<string>({ ...window, target: { type: "link", entity: partner, link: "head" }, recruit: "head" }));
}

/** Companion types of {@link coupleDance}. */
export namespace coupleDance {
  export type Role = "lead" | "follow";

  /** How high the heels of the standing feet are at one instant of a bar. */
  export interface IHeels {
    /** Quarters of a beat from the start of the bar. State one wherever a foot lands or leaves. */
    readonly at: number;

    /** Degrees the heels are up over the balls of the feet. */
    readonly degrees: number;
  }

  /** How a dance for two is danced, whatever the figure. */
  export interface IStyle {
    /** Beats of a bar. */
    readonly meter: number;

    /** Quarters of a beat a foot is in the air. */
    readonly swing: number;

    /** The height of a step, a share of the stature. */
    readonly lift: number;
    readonly stance: Omit<coupleSteps.IStance, "gapMetres">;

    /** Where the joined hands are beside the follower's right shoulder, in the follower's forearms. */
    readonly reach: { readonly out: number; readonly up: number; readonly ahead: number };

    /** The follower's forearms from the crown up to the joined hands of a turn. */
    readonly arch: number;

    /** What the hips and the knees of each do on the beat. */
    readonly moves: Readonly<Record<Role, readonly Groove.IMove[]>>;

    /** The heels through every bar, in order; flat when absent. */
    readonly heels?: readonly IHeels[];

    /** Where the hands of someone are who dances alone. */
    readonly alone: Readonly<Record<"left" | "right", Parameters<typeof handPlace>[1]>>;
  }

  export interface IProps {
    readonly name: string;
    readonly music: dancePlay.IMusic;
    readonly style: IStyle;
    readonly figures: readonly ICoupleFigure[];
    readonly leader: Omit<contactPlay.Role, "role">;
    readonly follower?: Omit<contactPlay.Role, "role">;
    readonly floor: IAutoMovieMotionFrameTarget;
    readonly gapMetres: number;
  }
}

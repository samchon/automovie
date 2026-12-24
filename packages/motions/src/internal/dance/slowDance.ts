import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanClearance as Clearance } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanMeeting as Meeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk as Trunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { contactPlay } from "../play/contactPlay";
import { supportedPlay } from "../play/supportedPlay";
import type { ICoupleFigure } from "./ICoupleFigure";
import { coupleSteps } from "./coupleSteps";
import type { dancePlay } from "./dancePlay";

/** Sway in each other's arms, a small step on one and on three, both around the same place. */
export function slowDance(
  props: slowDance.IProps,
): readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay] {
  const { music, first, second, holds, cheek, turnDegrees, style } = props;
  const clock = Groove.clock({ ...music, count: music.bars * 4, parts: 4 });
  const { at, windows, last } = clock;
  const participants = contactPlay.roles({ first, second });
  // Every step turns the couple by an equal share of the whole turn.
  const share: number = turnDegrees / (music.bars * 2);
  const figure: ICoupleFigure = {
    beats: 4,
    hold: "closed",
    end: { turn: share * 2 },
    steps: [
      { at: 0, lead: { turn: share } },
      { at: 2, lead: { turn: share * 2 } },
    ],
  };

  function part(
    role: "first" | "second",
    partner: string,
  ): IAutoMovieMotionHumanPlay {
    const own = role === "second";
    // The second one's body carries the joined hands, whoever's arm it is.
    const entity = own ? {} : { entity: partner };
    const person = own ? {} : { person: partner };
    const beside: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: { type: "link", ...entity, link: "chest" },
      axes: "heading",
      x: {
        ...person,
        shares: { shoulderHalfWidth: -1, forearm: -style.joined.out },
      },
      y: {
        ...person,
        from: { type: "site", ...entity, site: "shoulderRight" },
        shares: { forearm: style.joined.up },
      },
      z: { ...person, shares: { forearm: style.joined.ahead } },
    };
    return supportedPlay({
      name: "slowDanceSway", phases: clock.phases, decisive: "beat.1", cast: { role, participants },
      ...(music.manner === undefined ? {} : { manner: music.manner }),
      base: Base.footwork<string>({
        start: "start", end: "end", lift: { stature: style.lift },
        steps: coupleSteps({
          role: role === "first" ? "lead" : "follow", leader: first.performer, floor: props.floor,
          // A couple that does not turn has nowhere to step to.
          figures: turnDegrees === 0 ? [] : Array.from({ length: music.bars }, () => figure), swing: style.swing,
          stance: { ...style.stance, gapMetres: props.gapMetres },
        }).map(({ side, point, target, leave, time, stay }) => ({
          side, point, target, ...(stay === undefined ? {} : { stay }), leave: leave === undefined ? last : at(leave), time: time === undefined ? "end" : at(time),
        })),
      }),
      work: [
        ...Groove.over({
          beats: windows, ...(music.energy === undefined ? {} : { energy: music.energy }),
          moves: [{
            type: "sway", shift: { shares: { hipHalfWidth: style.sway } }, pattern: [1, 0],
            // Both go the same way, over the foot that has just landed.
            first: role === "first" ? "left" : "right",
          }],
        }),
        // @todo Waits for a touch that two bodies share while each moves by its own base.
        // Then neither part says that it leads the link.
        Meeting.link<string>({
          role: "lead", partner, start: at(-2), end: last,
          holds: holds[role].map((
            { type, side, on, joined },
          ): IAutoMovieMotionHumanMeeting.ILinkHold<string> => ({
            effector: { type, side }, on: { type: "site", entity: partner, site: on }, kind: joined ? "grip" : "bear",
            ...(joined ? { at: beside } : {}),
          })),
        }),
        Clearance.keep<string>({
          regions: ["soleLeft", "soleRight", "shinLeft", "shinRight"],
          obstacle: { type: "entity", entity: partner }, start: at(-2), end: last,
        }),
        // One of the two comes to the other; if both did, neither place would be settled.
        ...(own
          ? [Base.nestle<string>({
            partner, region: "sternum", partnerRegion: "sternum", gap: props.chestGapMetres, start: "start", end: at(-2),
          })]
          : []),
        ...(own && cheek !== undefined
          ? [Trunk.head<string>({
            goal: {
              effector: { type: "head", point: cheek === "left" ? "cheekLeft" : "cheekRight" }, align: "contact", track: "live",
              target: { type: "site", entity: partner, site: cheek === "left" ? "cheekLeft" : "cheekRight" },
            },
            start: "start", time: "beat.1", holdEnd: last, end: "end", recourse: ["rise", "lower"],
          })]
          : []),
      ],
    });
  }
  return [part("first", second.performer), part("second", first.performer)];
}

/** Companion types of {@link slowDance}. */
export namespace slowDance {
  /** One touch on the partner. */
  export interface IHold {
    readonly type: "hand" | "forearm";
    readonly side: AutoMovieHumanSide;

    /** Where it lies on the partner. */
    readonly on: AutoMovieHumanoidRegion;

    /** Whether the hand closes on the partner's, both held beside the second one's shoulder. */
    readonly joined?: true;
  }

  /** What each of the two lays on the other. */
  export type IHolds = Readonly<Record<"first" | "second", readonly IHold[]>>;

  /** How the two move and hold each other's hands, whatever the hold and the turn. */
  export interface IStyle {
    /** Quarters of a beat a foot takes to its next place. */
    readonly swing: number;

    /** The height of a step, a share of the stature. */
    readonly lift: number;
    readonly stance: Omit<coupleSteps.IStance, "gapMetres">;

    /** Hip half-widths the hips go to each side. */
    readonly sway: number;

    /**
     * Where joined hands are, in the second one's forearms: out to the right from a shoulder
     * half-width off the middle of the chest, up from the right shoulder and ahead of the chest.
     */
    readonly joined: { readonly out: number; readonly up: number; readonly ahead: number };
  }

  export interface IProps {
    readonly music: Omit<dancePlay.IMusic, "meter">;
    readonly first: Omit<contactPlay.Role, "role">;
    readonly second: Omit<contactPlay.Role, "role">;
    readonly floor: IAutoMovieMotionFrameTarget;
    readonly holds: IHolds;

    /** The cheek the second one lays on the same one of the first; the heads stay apart when absent. */
    readonly cheek: AutoMovieHumanSide | undefined;
    readonly turnDegrees: number;
    readonly style: IStyle;
    readonly gapMetres: number;
    readonly chestGapMetres: number;
  }
}

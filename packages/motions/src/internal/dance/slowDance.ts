import type {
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
import { SLOW_DANCE_HOLDS } from "./SLOW_DANCE_HOLDS";
import { coupleSteps } from "./coupleSteps";
import type { dancePlay } from "./dancePlay";

/** Sway in each other's arms, a small step on one and on three, both around the same place. */
export function slowDance(props: slowDance.IProps): readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay] {
  const { music, first, second, holdStyle, turnDegrees } = props;
  const clock = Groove.clock({ ...music, count: music.bars * 4, parts: 4 });
  const { at, windows, last } = clock;
  const participants = contactPlay.roles({ first, second });
  // Every step turns the couple by an equal share of the whole turn.
  const share: number = turnDegrees / (music.bars * 2);
  const figure: ICoupleFigure = {
    beats: 4, hold: "closed", end: { turn: share * 2 },
    steps: [{ at: 0, lead: { turn: share } }, { at: 2, lead: { turn: share * 2 } }],
  };

  function part(role: "first" | "second", partner: string): IAutoMovieMotionHumanPlay {
    const own = role === "second";
    // The second one's body carries the joined hands, whoever's arm it is.
    const entity = own ? {} : { entity: partner };
    const person = own ? {} : { person: partner };
    const beside: IAutoMovieMotionFrameTarget = {
      type: "proportional", of: { type: "link", ...entity, link: "chest" }, axes: "heading",
      x: { ...person, shares: { shoulderHalfWidth: -1, forearm: -0.4 } },
      y: { ...person, from: { type: "site", ...entity, site: "shoulderRight" }, shares: { forearm: -0.3 } },
      z: { ...person, shares: { forearm: 0.6 } },
    };
    return supportedPlay({
      name: "slowDanceSway", phases: clock.phases, decisive: "beat.1", cast: { role, participants },
      ...(music.manner === undefined ? {} : { manner: music.manner }),
      base: Base.footwork<string>({
        start: "start", end: "end", lift: { stature: 0.008 },
        steps: coupleSteps({
          role: role === "first" ? "lead" : "follow", leader: first.performer, floor: props.floor,
          figures: Array.from({ length: music.bars }, () => figure), swing: 4,
          stance: { toes: 0.3, aside: 0.5, gapMetres: props.gapMetres },
        }).map(({ side, point, target, leave, time }) => ({
          side, point, target, leave: leave === undefined ? last : at(leave), time: time === undefined ? "end" : at(time),
        })),
      }),
      work: [
        ...Groove.over({
          beats: windows, ...(music.energy === undefined ? {} : { energy: music.energy }),
          moves: [{
            type: "sway", shift: { shares: { hipHalfWidth: 0.5 } }, pattern: [1, 0],
            // Both go the same way, over the foot that has just landed.
            first: role === "first" ? "left" : "right",
          }],
        }),
        Meeting.link<string>({
          role: "lead", partner, start: at(-2), end: last,
          holds: SLOW_DANCE_HOLDS[holdStyle][role].map(({ type, side, on, joined }): IAutoMovieMotionHumanMeeting.ILinkHold<string> => ({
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
        ...(own && props.cheekProximity
          ? [Trunk.head<string>({
            goal: {
              effector: { type: "head", point: "cheekRight" }, align: "contact", track: "live",
              target: { type: "site", entity: partner, site: "cheekRight" },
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
  export interface IProps {
    readonly music: Omit<dancePlay.IMusic, "meter">;
    readonly first: Omit<contactPlay.Role, "role">;
    readonly second: Omit<contactPlay.Role, "role">;
    readonly floor: IAutoMovieMotionFrameTarget;
    readonly holdStyle: keyof typeof SLOW_DANCE_HOLDS;
    readonly cheekProximity: boolean;
    readonly turnDegrees: number;
    readonly gapMetres: number;
    readonly chestGapMetres: number;
  }
}

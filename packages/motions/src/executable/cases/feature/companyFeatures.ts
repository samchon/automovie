import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSocial as Social } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import { actPromises as See } from "../internal/actPromises";
import { heldWineGlass } from "../internal/heldWineGlass";
import { socialActCase } from "../internal/socialActCase";
import { ACTING_LINE } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, FACING, BESIDE, at, bystander, siteOf, withPartner, world } = socialActCase;

const LOCATION = here();
const FIRST = { performer: "a", action: "act" } as const;
const SECOND = { performer: "b", action: "act" } as const;

/** Metres a partner shifts to the own right while the other one keeps the touch. */
const SHIFT: number = 0.08;

/**
 * A touch that goes on while something else happens: the partner moves under it, somebody
 * speaks, or the two of them walk.
 */
export function companyFeatures(): readonly IMotionFeatureCase[] {
  const held = See.during("ready", "relax");
  return [
    socialActCase({
      name: "social-act-whisper-line", performers: FACING, order: ["ready", "relax"],
      tracks: [
        ["a", "act", () => Social.whisper({
          approach: 0.7, hold: WHISPERED + 0.2, withdraw: 0.6,
          partner: "b", ear: "left", offset: at(0, GAP, 0), line: ACTING_LINE,
        })],
        bystander(),
      ],
      seen: [
        // Shut before the word and after it, and open in its middle.
        { type: "show", subject: "a", channel: "jawOpen", during: See.at("ready", said(WHISPERED)), maximum: 0.02 },
        { type: "show", subject: "a", channel: "jawOpen", during: See.at(said(VOWEL)), minimum: 0.05 },
        // The word is spoken at the ear and never into it.
        See.apart(["a", "mouth"], ["b", "earLeft"], held, { minimum: GAP - Tolerance.FILM_SITE, maximum: 2 * GAP }),
      ],
    }),
    // The shoulder already moves as the hand comes to it, and goes on under the palm.
    socialActCase({
      name: "social-comfort-moving", performers: FACING, order: ["ready", "relax"],
      tracks: [
        ["a", "act", () => Social.comfort({
          approach: 0.7, hold: 1.2, withdraw: 0.6, side: "right", target: siteOf("b", "shoulderLeft"), delay: 0.15,
        })],
        ["b", "act", () => shifting({ approach: 0.3, hold: 1.2, withdraw: 1 })],
      ],
      seen: [
        See.meets(["a", "palmRight"], ["b", "shoulderLeft"], held),
        {
          type: "travel", point: See.point(["b", "shoulderLeft"]), along: ASIDE,
          from: See.event("ready"), to: See.event("relax"), minimum: SHIFT / 2,
        },
      ],
    }),
    socialActCase({
      name: "social-act-kiss-cheek-moving", performers: FACING, order: ["closing", "ready", "relax"],
      tracks: [
        ["a", "act", () => Social.cheekKiss({
          approach: 0.7, hold: 1.2, withdraw: 0.6, partner: "b", cheek: "left", style: Social.KISSES.peck,
        })],
        ["b", "act", () => shifting({ approach: 0.9, hold: 0.8, withdraw: 0.8 })],
      ],
      seen: [
        See.meets(["a", "mouth"], ["b", "cheekLeft"], held),
        {
          type: "travel", point: See.point(["b", "cheekLeft"]), along: ASIDE,
          from: See.event("ready"), to: See.event("relax"), minimum: SHIFT - 2 * Tolerance.FILM_SITE,
        },
      ],
    }),
    // One glass in a right hand and one in a left hand, on the same side of the two.
    socialActCase({
      name: "social-toast-glasses", performers: withPartner(0, 0.6, 180), order: ["meet", "rebound"],
      props: [heldWineGlass("a", "right"), heldWineGlass("b", "left")],
      tracks: [["a", "act", () => toast()[0]], ["b", "act", () => toast()[1]]],
      seen: [
        { type: "last", from: See.event("meet"), to: See.event("meet", "b"), minimum: 0, maximum: 0 },
        See.meets(See.siteOf("glass-a", "lip"), See.siteOf("glass-b", "lip"), See.at("meet")),
        See.past(See.siteOf("glass-a", "lip"), See.joint("a", "hips"), See.UP, See.at("meet")),
        See.carries("a", "glass-a", See.during("start", "end")), See.carries("b", "glass-b", See.during("start", "end")),
      ],
    }),
    // Six regular steps of the leader, and the follower's within less than half a step of them.
    socialActCase({
      name: "social-act-hand-walk-in-step", performers: BESIDE, order: ["walk", "release"],
      tracks: [["a", "act", () => strolling()[0]], ["b", "act", () => strolling()[1]]],
      seen: [
        ...(["a", "b"] as const).map((subject) => ({
          type: "lands" as const, points: [See.socket(subject, "ballLeft"), See.socket(subject, "ballRight")],
          instants: Array.from({ length: FOOTFALLS }, (_, i) =>
            ({ type: "after" as const, of: See.event("walk"), seconds: (i + 1) * STEPS.period })),
          during: See.during("walk", "end"), ...(subject === "a" ? {} : { within: 0.4 * STEPS.period }),
        })),
        See.holds("a", "rightHand", "b", See.during("walk", "release")),
        See.holds("b", "leftHand", "a", See.during("walk", "release")),
      ],
    }),
    hipCarried(),
  ];
}

const STEPS = { lead: "left", length: 0.4, period: 0.5, swing: 0.8, lift: 0.04 } as const;
/** Metres of the walk, and its footfalls: five steps on the way and the closing one. */
const WAY: number = 1.8;
const FOOTFALLS: number = 6;

/** Metres the whispering mouth keeps from the ear. */
const GAP: number = 0.03;

/** Seconds of the line, and the second at which its vowel is widest. */
const WHISPERED: number = 45 / ACTING_LINE.fps;
const VOWEL: number = 19 / ACTING_LINE.fps;

/** The own right of somebody who faces the first performer. */
const ASIDE = { x: 1, y: 0, z: 0 } as const;

/** A second of the line, which starts when the mouth is at the ear. */
function said(seconds: number): IMotionFeatureCase.IAfter {
  return { type: "after", of: See.event("ready"), seconds };
}

/** The weight goes over the right foot through the hold and comes back after it. */
function shifting(timing: contactPlay.Timing): IAutoMovieMotionHumanPlay {
  return contactPlay("shifting", timing, [AutoMovieMotionHumanTrunk.lean({
    toward: { type: "heading", azimuth: -90 }, shift: SHIFT, start: "ready", end: "end",
    rise: { start: "ready", end: "relax" }, fall: { start: "relax", end: "end" },
  })], "ready", "relax");
}

function toast(): ReturnType<typeof Social.toast> {
  return Social.toast({
    approach: 0.4, hold: 0.2, withdraw: 0.4, width: 0.07,
    participants: [
      { ...FIRST, role: "initiator", side: "right", glass: { prop: "glass-a", rim: "lip" } },
      { ...SECOND, role: "responder", side: "left", glass: { prop: "glass-b", rim: "lip" } },
    ],
  });
}

function strolling(): ReturnType<typeof Social.handHoldWalk> {
  return Social.handHoldWalk({
    approach: 0.7, hold: FOOTFALLS * STEPS.period, withdraw: 0.6, lead: FIRST, follow: SECOND,
    route: { target: world(0, 0, WAY), steps: STEPS }, side: "right", fingers: Social.HAND_HOLDS.palmToPalm,
  });
}

/** The bearer waits for the lift, walks with the borne person on the hip and sets them down. */
function hipCarried(): IMotionFeatureCase {
  const carrying = See.during("held", "setDown");
  const load = { lift: 1, hold: 3, setDown: 0.8 } as const;
  return {
    name: "social-act-hip-carry-walk",
    location: LOCATION,
    // The survey has no child, so the smallest adult is carried.
    performers: [...ONE, { subject: "b", body: "f-small", at: { x: 0, y: 0, z: 0.55 }, yaw: 180 }],
    get composition() {
      const [bearer, borne] = Social.hipCarry({
        ...load, partners: { bearer: "a", borne: "b" }, side: "left", leanDegrees: Social.HIP_CARRY_LEAN_DEGREES,
      });
      return [
        AutoMovieMotionHumanChain.subject("a", LOCATION).play({
          id: "stroll",
          ...contactPlay("stroll", { approach: load.lift, hold: load.hold, withdraw: load.setDown }, [
            AutoMovieMotionHumanBase.travel({ target: world(0, 0, WAY), start: "walk", end: "release" }),
          ], "walk", "release"),
        }).over({ id: "act", ...bearer }),
        AutoMovieMotionHumanChain.subject("b", LOCATION).play({ id: "act", ...borne }),
      ];
    },
    promises: [
      { type: "order", instants: [See.event("held"), See.event("setDown")] },
      See.arrives("a", 0, WAY, See.at("setDown")),
      See.walks("a", "held", "setDown", WAY - 0.1), See.walks("b", "held", "setDown", WAY - 0.1),
      See.meets(["b", "thighInnerLeft"], ["a", "hipLeft"], carrying),
      See.holds("a", "leftHand", "b", carrying),
      See.flies("b", carrying), See.lands("b", See.at("end")),
    ],
  };
}

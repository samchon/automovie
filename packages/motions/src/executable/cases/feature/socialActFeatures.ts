import {
  AutoMovieArchetypeInfant,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeWall,
} from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanSocial as Social } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, FACING, BESIDE, at, bystander, fixture, inHand, siteOf, withPartner, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/socialActFeatures.ts",
  line: 1,
  column: 1,
};
const TIMING = { approach: 0.7, hold: 1.2, withdraw: 0.6 } as const;
const FIRST = { performer: "a", action: "act" } as const;
const SECOND = { performer: "b", action: "act" } as const;
const FACE_OF_B = siteOf("b", "face");
const ROUTE = { target: world(0, 0, 1.8) };
const FIVE = [
  { performer: "a", action: "act", role: "initiator", side: "right" },
  { performer: "b", action: "act", role: "responder", side: "right" },
] as const;
const CARRY = { partners: { bearer: "a", borne: "b" }, lift: 1, hold: 2, setDown: 0.8 } as const;
const X = { x: 1, y: 0, z: 0 } as const;
const Z = { x: 0, y: 0, z: 1 } as const;

/** Company and touch: two people each play their own part of one agreement. */
export function socialActFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(Object.entries(Social.HUGS) as [keyof typeof Social.HUGS, typeof Social.HUGS.warm][]).map(
      ([style, preset]) => pair(`social-act-hug-${style.toLowerCase()}`, () =>
        Social.hug({ ...TIMING, ...preset, first: FIRST, second: SECOND }),
      ["ready", "relax"]),
    ),
    pair("social-act-kiss-tender", () => [
      Social.cheekKiss({ ...TIMING, partner: "b", cheek: "left", style: Social.KISSES.tender }),
      Social.cheekKiss({ ...TIMING, partner: "a", cheek: "left", style: Social.KISSES.peck }),
    ], ["closing", "ready", "relax"]),
    pair("social-act-kiss-forehead", () => [
      Social.foreheadKiss({ ...TIMING, partner: "b", style: Social.KISSES.greeting }),
      kissed(Social.KISSES.greeting),
    ], ["closing", "ready", "relax"]),
    pair("social-act-kiss-double", () => [doubleKiss("b"), doubleKiss("a")],
      ["closing", "ready", "leave", "again", "relax"]),
    pair("social-act-hand-kiss", () => Social.handKiss({
      ...TIMING, ...Social.HAND_KISS, kisser: FIRST, offerer: SECOND,
      side: "right", taking: "right", width: 0.08, style: Social.KISSES.peck,
    }), ["taken", "closing", "ready", "relax"]),
    pair("social-act-lip-kiss", () => [
      Social.lipKiss({ ...TIMING, partner: "b", style: Social.KISSES.tender }),
      kissed(Social.KISSES.tender),
    ], ["closing", "ready"], { performers: withPartner(0, 0.45, 180) }),
    pair("social-act-whisper-listen", () => [
      Social.whisper({ ...TIMING, partner: "b", ear: "left", shield: "left", offset: at(0, 0, 0.03) }),
      Social.whisperListen({ ...TIMING, toward: siteOf("a", "face"),
        angle: 8, tilt: { toward: "right", degrees: 8 } }),
    ], ["ready", "relax"]),
    pair("social-act-pinky", () => [
      Social.pinkyPromise({ ...TIMING, ...Social.PINKY_PROMISE,
        participants: FIVE, role: "initiator" }),
      Social.pinkyPromise({ ...TIMING, ...Social.PINKY_PROMISE,
        participants: FIVE, role: "responder" }),
    ], ["meet", "stamp", "rebound"]),
    pair("social-act-hand-hold", () => Social.handHold({
      ...TIMING, first: FIRST, second: SECOND, fingers: Social.HAND_HOLDS.interlacedFingers,
      width: 0.08, accent: Social.HAND_ACCENTS.squeeze,
    }), ["joined", "press1", "eased1", "relax"], { performers: BESIDE }),
    pair("social-act-hand-walk", () => Social.handHoldWalk({
      ...TIMING, hold: 3, lead: FIRST, follow: SECOND, route: ROUTE, side: "right",
      fingers: Social.HAND_HOLDS.palmToPalm,
    }), ["walk", "release"], { performers: BESIDE }),
    pair("social-act-arm-in-arm", () => Social.armInArmWalk({
      ...TIMING, hold: 3, host: FIRST, guest: SECOND, route: ROUTE, side: "right",
    }), ["walk", "release"], { performers: BESIDE }),
    pair("social-act-head-on-shoulder", () => Social.headOnShoulder({
      ...TIMING, ...Social.HEAD_ON_SHOULDER, rester: FIRST, supporter: SECOND,
      shoulder: "left", armAround: true, supporterHeadRest: true,
    }), ["ready", "relax"], { performers: BESIDE }),
    one("social-act-shoulder-pat", () => Social.shoulderPat({
      ...TIMING, count: 2, side: "right", target: siteOf("b", "shoulderLeft"),
      liftMetres: 0.08, squeeze: { curlDegrees: 30, seconds: 0.4 }, nodDegrees: 10,
    }), ["ready", "squeeze", "strokeEnd"], { performers: FACING }),
    one("social-act-back-rub", () => Social.backRub({
      approach: 0.7, withdraw: 0.6, side: "right", target: siteOf("b", "upperBack"),
      rub: Social.BACK_RUBS.circular, leanDegrees: 10,
    }), ["rub", "relax"], { performers: withPartner(0, 0.5, 0) }),
    // The left hand of someone face to face hangs before the right one.
    one("social-act-hand-squeeze", () => Social.handSqueeze({
      ...TIMING, side: "right", partner: "b", hand: "left", on: "handBack",
      accent: { ...Social.HAND_ACCENTS.squeeze, count: 2 }, nodDegrees: 8,
    }), ["taken", "press1", "eased2", "relax"], { performers: FACING }),
    pair("social-act-secret-handshake", () => Social.secretHandshake({
      approach: 0.6, withdraw: 0.6, first: FIRST, second: SECOND, width: 0.1,
      beats: [
        { beat: Social.HAND_BEATS.highFive, seconds: 0.35 },
        { beat: Social.HAND_BEATS.backhandSlap, seconds: 0.35 },
        { beat: Social.HAND_BEATS.fistBump, seconds: 0.35 },
      ],
    }), ["beat1", "beat2", "beat3", "relax"]),
    pair("social-act-dap", () => Social.dap({
      approach: 0.6, withdraw: 0.6, first: FIRST, second: SECOND, width: 0.1,
      leanDegrees: 10, beats: { slap: 0.25, grasp: 0.3, pull: 0.3 },
      pats: { count: 2, cycleSeconds: 0.4, liftMetres: 0.05 },
    }), ["slap", "grasp", "pull", "pat"]),
    pair("social-act-chest-bump", () => Social.chestBump({
      ...Social.CHEST_BUMP, pump: "right",
      first: { partner: "b", to: { x: 0, y: 0, z: 0.2 }, foot: "right", push: 0.3, recover: 0.4 },
      second: { partner: "a", to: { x: 0, y: 0, z: 0.45 }, foot: "right", push: 0.3, recover: 0.4 },
    }), ["takeoff", "bump", "touchdown"]),
    pair("social-act-high-five", () => Social.highFive({
      ...TIMING, width: 0.1, participants: FIVE,
    }), ["meet", "rebound"]),
    // The chair's front edge stands just behind the heels of the one who sits.
    pair("social-act-help-sit", () => Social.helpSit({
      ...TIMING, helper: FIRST, helped: SECOND, elbow: "left", settleSeconds: 1.5,
      crouch: Social.HELP_SIT_CROUCH, seat: siteOf("chair", "seat"),
    }), ["steadied", "contact", "seated"], { props: () => [
      fixture("chair", AutoMovieArchetypeSeat.create({
        location: LOCATION, kind: "dining", mass: 5, seatDepth: 0.42,
      }, 1), at(0, 0, 0.85, 180)),
    ] }),
    one("social-act-offer-arm", () => Social.offerArm({
      ...TIMING, side: "right", toward: FACE_OF_B, nodDegrees: 8,
    }), ["ready", "relax"], { performers: BESIDE }),
    pair("social-act-walk-alone", () => Social.supportWalkAlone({
      ...TIMING, hold: 3, helped: FIRST, helper: SECOND, route: ROUTE, side: "right",
    }), ["walk", "release"], { performers: BESIDE }),
    pair("social-act-lift-child", () => Social.liftChild(CARRY), ["held", "setDown"]),
    pair("social-act-hip-carry", () => Social.hipCarry({
      ...CARRY, side: "left", leanDegrees: Social.HIP_CARRY_LEAN_DEGREES,
    }), ["held", "setDown"]),
    one("social-act-burp", () => Social.burpInfant({
      approach: 0.7, withdraw: 0.6, infant: "infant", shoulder: "left",
      pats: { count: 4, cycleSeconds: Social.BURP_PAT_SECONDS, liftMetres: 0.04 },
    }), ["patting", "relax"], { props: () => [infant()] }),
    one("social-act-rock", () => Social.rockToSleep({
      ...TIMING, hold: 3, infant: "infant", crook: "left",
      sway: { amplitude: 0.04, period: 1.6 },
    }), ["held", "relax"], { props: () => [infant()] }),
    // Two people talk across the way, 0.9 m from one's middle to the other's.
    one("social-act-crowd", () => Social.crowdNavigate({
      ...TIMING, hold: 3, route: { ...ROUTE, facing: { type: "yaw", yaw: -70 }, elbows: 0 },
      way: { mode: "squeezeThrough", lead: "left", nods: { count: 2, degrees: 8 } },
    }), ["walk", "release"], { performers: [
      ...withPartner(-0.45, 0.9, 90),
      { subject: "c", body: "m-average", at: { x: 0.45, y: 0, z: 0.9 }, yaw: -90 },
    ] }),
    one("social-act-turn-to-speaker", () => Social.turnToSpeaker({
      hold: 1, withdraw: 0.6, leadSeconds: 0.25, turnSeconds: 0.7, body: "pivot",
      attitude: Social.ATTITUDES.attentive, speaker: FACE_OF_B,
    }), ["glance", "turn", "relax"], { performers: withPartner(1.2, 0.2, -90) }),
    one("social-act-double-take", () => Social.doubleTake({
      ...Social.DOUBLE_TAKE_SECONDS, target: FACE_OF_B, awayTarget: siteOf("b", "soleRight"),
      face: Social.DOUBLE_TAKE_FACES.surprise, holdSeconds: 0.8,
      overshootDegrees: 8, recoilDegrees: 5,
    }), ["glance", "away", "snap", "held"], { performers: withPartner(0.5, 1.6, 180) }),
    // The partition's back is 0.29 m ahead and its +X end 0.15 m to the performer's left.
    one("social-act-peek", () => Social.peek({
      ...TIMING, hold: Social.COVERT_SECONDS.peek, withdraw: Social.COVERT_SECONDS.duckBack,
      edge: world(0.15, 1.6, 0.2), target: FACE_OF_B, side: "left",
      hand: { side: "right", on: world(-0.15, 1.35, 0.29, -90, X) },
      exposureMetres: Social.PEEK_EXPOSURES.halfHead,
    }), ["ready", "relax"], {
      performers: withPartner(0, 2.5, 180), props: () => [partition(at(-0.45, 0, 0.35))],
    }),
    // The partition's face is 0.29 m to the performer's left.
    one("social-act-eavesdrop", () => Social.eavesdrop({
      ...TIMING, hold: Social.COVERT_SECONDS.eavesdrop, ear: "left",
      surface: world(0.29, 1.6, 0, 90, Z), palm: { side: "left", on: world(0.29, 1.4, 0.3, 90, Z) },
    }), ["ready", "relax"], { props: () => [partition(at(0.35, 0, 0.2, -90))] }),
  ];
}

/** The part of the one who is kissed, on the clock of the one who kisses. */
function kissed({ blinkLeadSeconds }: Social.IKissStyle): IAutoMovieMotionHumanPlay {
  return Social.receiveKiss({ ...TIMING, blinkLeadSeconds, chinDegrees: Social.KISSED_CHIN_DEGREES });
}

/** Both greet with the left cheek first, as two who pass on the same side do. */
function doubleKiss(partner: string): IAutoMovieMotionHumanPlay {
  return Social.cheekKiss({
    ...TIMING, partner, cheek: "left", style: Social.KISSES.greeting,
    crossSeconds: Social.KISS_CROSS_SECONDS,
  });
}

function infant(): IAutoMovieMotionPerformance.IProp {
  return inHand("infant", AutoMovieArchetypeInfant.create({
    location: LOCATION, length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1,
  }), "left", "seat");
}

function partition(frame: ReturnType<typeof at>): IAutoMovieMotionPerformance.IProp {
  return fixture("wall", AutoMovieArchetypeWall.create({
    location: LOCATION, kind: "full", height: 2.4, length: 1.2, thickness: 0.12, mass: 160,
  }), frame);
}

interface IStaging {
  performers?: readonly IMotionFeatureCase.IPerformer[];
  props?: () => IAutoMovieMotionPerformance.IProp[];
}

/** Two people, face to face when no marks are given, who each play a part. */
function pair(
  name: string,
  plays: () => readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay],
  order: readonly string[],
  { performers = FACING, props }: IStaging = {},
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order, ...(props === undefined ? {} : { props: props() }),
    tracks: [["a", "act", () => plays()[0]], ["b", "act", () => plays()[1]]],
  });
}

/** One person's act; everyone else on the marks stands through it. */
function one(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  order: readonly string[],
  { performers = ONE, props }: IStaging = {},
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order, ...(props === undefined ? {} : { props: props() }),
    tracks: [["a", "act", play], ...performers.slice(1).map(({ subject }) => bystander(subject))],
  });
}

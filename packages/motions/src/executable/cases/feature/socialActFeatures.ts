import { AutoMovieMotionHumanSocial as Social } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, FACING, BESIDE, prop } = socialActCase;

const TIMING = { approach: 0.7, hold: 1.2, withdraw: 0.6 } as const;
const FIRST = { performer: "a", action: "act" } as const;
const SECOND = { performer: "b", action: "act" } as const;
const FACE_OF_B = { type: "site", entity: "b", site: "face" } as const;
const ROUTE = {
  target: { type: "world", transform: {
    position: { x: 0, y: 0, z: 1.8 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  } },
} as const;
const FIVE = [
  { performer: "a", action: "act", role: "initiator", side: "right" },
  { performer: "b", action: "act", role: "responder", side: "right" },
] as const;
const CARRY = { partners: { bearer: "a", borne: "b" }, lift: 1, hold: 2, setDown: 0.8 } as const;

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
    one("social-act-kiss-forehead", "a", () => Social.foreheadKiss({
      ...TIMING, partner: "b", style: Social.KISSES.greeting,
    }), ["closing", "ready", "relax"]),
    one("social-act-kiss-double", "a", () => Social.cheekKiss({
      ...TIMING, partner: "b", cheek: "left", style: Social.KISSES.greeting,
      crossSeconds: Social.KISS_CROSS_SECONDS,
    }), ["closing", "ready", "leave", "again", "relax"]),
    pair("social-act-hand-kiss", () => Social.handKiss({
      ...TIMING, ...Social.HAND_KISS, kisser: FIRST, offerer: SECOND,
      side: "right", taking: "right", width: 0.08, style: Social.KISSES.peck,
    }), ["taken", "closing", "ready", "relax"]),
    one("social-act-lip-kiss", "a", () => Social.lipKiss({
      ...TIMING, partner: "b", style: Social.KISSES.tender,
    }), ["closing", "ready"]),
    pair("social-act-whisper-listen", () => [
      Social.whisper({ ...TIMING, partner: "b", ear: "left", shield: "left", offset: {
        position: { x: 0, y: 0, z: 0.03 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      } }),
      Social.whisperListen({ ...TIMING, toward: { type: "site", entity: "a", site: "face" },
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
    }), ["joined", "press1", "eased1", "relax"], BESIDE),
    pair("social-act-hand-walk", () => Social.handHoldWalk({
      ...TIMING, hold: 3, lead: FIRST, follow: SECOND, route: ROUTE, side: "right",
      fingers: Social.HAND_HOLDS.palmToPalm,
    }), ["walk", "release"], BESIDE),
    pair("social-act-arm-in-arm", () => Social.armInArmWalk({
      ...TIMING, hold: 3, host: FIRST, guest: SECOND, route: ROUTE, side: "right",
    }), ["walk", "release"], BESIDE),
    pair("social-act-head-on-shoulder", () => Social.headOnShoulder({
      ...TIMING, ...Social.HEAD_ON_SHOULDER, rester: FIRST, supporter: SECOND,
      shoulder: "left", armAround: true, supporterHeadRest: true,
    }), ["ready", "relax"], BESIDE),
    one("social-act-shoulder-pat", "a", () => Social.shoulderPat({
      ...TIMING, count: 2, side: "right", target: { type: "site", entity: "b", site: "shoulderLeft" },
      liftMetres: 0.08, squeeze: { curlDegrees: 30, seconds: 0.4 }, nodDegrees: 10,
    }), ["ready", "squeeze", "strokeEnd"]),
    one("social-act-back-rub", "a", () => Social.backRub({
      approach: 0.7, withdraw: 0.6, side: "right",
      target: { type: "site", entity: "b", site: "upperBack" },
      rub: Social.BACK_RUBS.circular, leanDegrees: 10,
    }), ["rub", "relax"]),
    one("social-act-hand-squeeze", "a", () => Social.handSqueeze({
      ...TIMING, side: "right", partner: "b", hand: "right", on: "palm",
      accent: { ...Social.HAND_ACCENTS.squeeze, count: 2 }, nodDegrees: 8,
    }), ["taken", "press1", "eased2", "relax"]),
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
    pair("social-act-help-sit", () => Social.helpSit({
      ...TIMING, helper: FIRST, helped: SECOND, elbow: "left", settleSeconds: 1.5,
      crouchMetres: 0.15, seat: { type: "site", entity: "chair", site: "seat" },
    }), ["steadied", "contact", "seated"], FACING, [prop("chair", { x: 0, y: 0.45, z: 0.95 }, {
      seat: { x: 0, y: 0, z: 0 },
    })]),
    one("social-act-offer-arm", "a", () => Social.offerArm({
      ...TIMING, side: "right", toward: FACE_OF_B, nodDegrees: 8,
    }), ["ready", "relax"]),
    pair("social-act-walk-alone", () => Social.supportWalkAlone({
      ...TIMING, hold: 3, helped: FIRST, helper: SECOND, route: ROUTE, side: "right",
    }), ["walk", "release"], BESIDE),
    pair("social-act-lift-child", () => Social.liftChild(CARRY), ["held", "setDown"]),
    pair("social-act-hip-carry", () => Social.hipCarry({
      ...CARRY, side: "left", leanDegrees: Social.HIP_CARRY_LEAN_DEGREES,
    }), ["held", "setDown"]),
    one("social-act-burp", "a", () => Social.burpInfant({
      approach: 0.7, withdraw: 0.6, infant: "infant", shoulder: "left",
      pats: { count: 4, cycleSeconds: Social.BURP_PAT_SECONDS, liftMetres: 0.04 },
    }), ["patting", "relax"], [prop("infant", { x: 0.2, y: 1.1, z: 0.25 }, {
      seat: { x: 0, y: -0.2, z: 0 }, mouth: { x: 0, y: 0.2, z: 0.08 }, back: { x: 0, y: 0.1, z: 0 },
    })], ONE),
    one("social-act-rock", "a", () => Social.rockToSleep({
      ...TIMING, hold: 3, infant: "infant", crook: "left",
      sway: { amplitude: 0.04, period: 1.6 },
    }), ["held", "relax"], [prop("infant", { x: 0.2, y: 1.1, z: 0.25 }, {
      back: { x: 0, y: 0.1, z: 0 },
    })], ONE),
    one("social-act-crowd", "a", () => Social.crowdNavigate({
      ...TIMING, hold: 3, route: ROUTE,
      way: { mode: "squeezeThrough", lead: "left", nods: { count: 2, degrees: 8 } },
    }), ["walk", "release"], undefined, ONE),
    one("social-act-turn-to-speaker", "a", () => Social.turnToSpeaker({
      hold: 1, withdraw: 0.6, leadSeconds: 0.25, turnSeconds: 0.7, body: "pivot",
      attitude: Social.ATTITUDES.attentive, speaker: FACE_OF_B,
    }), ["glance", "turn", "relax"]),
    one("social-act-double-take", "a", () => Social.doubleTake({
      ...Social.DOUBLE_TAKE_SECONDS, target: FACE_OF_B,
      awayTarget: { type: "site", entity: "b", site: "soleRight" },
      face: Social.DOUBLE_TAKE_FACES.surprise, holdSeconds: 0.8,
      overshootDegrees: 8, recoilDegrees: 5,
    }), ["glance", "away", "snap", "held"]),
    one("social-act-peek", "a", () => Social.peek({
      ...TIMING, hold: Social.COVERT_SECONDS.peek, withdraw: Social.COVERT_SECONDS.duckBack,
      edge: { type: "site", entity: "wall", site: "edge" }, target: FACE_OF_B, side: "left",
      hand: { side: "right", on: { type: "site", entity: "wall", site: "cover" } },
      exposureMetres: Social.PEEK_EXPOSURES.halfHead,
    }), ["ready", "relax"], [prop("wall", { x: 0, y: 1.6, z: 0.35 }, {
      edge: { x: 0, y: 0, z: 0 }, cover: { x: -0.15, y: -0.3, z: 0 },
    })]),
    one("social-act-eavesdrop", "a", () => Social.eavesdrop({
      ...TIMING, hold: Social.COVERT_SECONDS.eavesdrop, ear: "left",
      surface: { type: "site", entity: "wall", site: "panel" },
      palm: { side: "left", on: { type: "site", entity: "wall", site: "palm" } },
    }), ["ready", "relax"], [prop("wall", { x: 0.3, y: 1.55, z: 0.15 }, {
      panel: { x: 0, y: 0, z: 0 }, palm: { x: 0, y: -0.25, z: 0.2 },
    })], ONE),
  ];
}

function pair(
  name: string,
  plays: () => readonly [Track, Track],
  order: readonly string[],
  performers = FACING,
  props?: ReturnType<typeof prop>[],
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order, ...(props === undefined ? {} : { props }),
    tracks: [["a", "act", () => plays()[0]], ["b", "act", () => plays()[1]]],
  });
}

type Track = ReturnType<Parameters<typeof socialActCase>[0]["tracks"][number][2]>;

function one(
  name: string,
  action: string,
  play: () => Track,
  order: readonly string[],
  props?: ReturnType<typeof prop>[],
  performers = FACING,
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order,
    ...(props === undefined ? {} : { props }),
    tracks: [["a", action, play]],
  });
}

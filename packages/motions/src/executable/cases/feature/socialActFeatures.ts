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

/** Company and touch: two people each play their own part of one agreement. */
export function socialActFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(Object.entries(Social.HUGS) as [keyof typeof Social.HUGS, typeof Social.HUGS.warm][]).map(
      ([style, preset]) => pair(`social-act-hug-${style.toLowerCase()}`, () =>
        Social.hug({ ...TIMING, ...preset, first: FIRST, second: SECOND }),
      ["ready", "relax"]),
    ),
    pair("social-act-kiss-tender", () => [
      Social.cheekKiss({ ...TIMING, partner: "b", style: Social.KISSES.tender }),
      Social.cheekKiss({ ...TIMING, partner: "a", style: Social.KISSES.peck }),
    ], ["closing", "ready", "relax"]),
    one("social-act-kiss-double", "a", () => Social.foreheadKiss({
      ...TIMING, partner: "b", style: Social.KISSES.greetingDouble,
    }), ["closing", "ready", "relax"]),
    one("social-act-hand-kiss", "a", () => Social.handKiss({
      ...TIMING, partner: "b", hand: "right", style: Social.KISSES.peck,
    }), ["closing", "ready"]),
    one("social-act-lip-kiss", "a", () => Social.lipKiss({
      ...TIMING, partner: "b", style: Social.KISSES.tender,
    }), ["closing", "ready"]),
    pair("social-act-whisper-listen", () => [
      Social.whisper({ ...TIMING, partner: "b", shield: "left", offset: {
        position: { x: 0, y: 0, z: 0.03 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      } }),
      Social.whisperListen({ ...TIMING, toward: { type: "site", entity: "a", site: "face" },
        angle: 8 }),
    ], ["ready", "relax"]),
    pair("social-act-pinky", () => [
      Social.pinkyPromise({ ...TIMING, ...Social.PINKY_PROMISE, width: 0.08,
        participants: FIVE, role: "initiator" }),
      Social.pinkyPromise({ ...TIMING, ...Social.PINKY_PROMISE, width: 0.08,
        participants: FIVE, role: "responder" }),
    ], ["meet", "stamp", "rebound"]),
    pair("social-act-hand-hold", () => Social.handHold({
      ...TIMING, first: FIRST, second: SECOND, grip: "interlacedFingers", width: 0.08,
      squeeze: { curlDegrees: 20, seconds: 0.4, afterSeconds: 0.4 },
    }), ["joined", "squeeze", "relax"], BESIDE),
    pair("social-act-hand-walk", () => Social.handHoldWalk({
      ...TIMING, hold: 3, lead: FIRST, follow: SECOND, route: ROUTE, site: "palmRight",
      side: "left", grip: "palmToPalm",
    }), ["walk", "release"], BESIDE),
    pair("social-act-arm-in-arm", () => Social.armInArmWalk({
      ...TIMING, hold: 3, host: FIRST, guest: SECOND, route: ROUTE, arm: "upperArmRight",
      side: "left",
    }), ["walk", "release"], BESIDE),
    pair("social-act-head-on-shoulder", () => Social.headOnShoulder({
      ...TIMING, hold: Social.HEAD_ON_SHOULDER_HOLD, rester: FIRST, supporter: SECOND,
      shoulder: "left", armAround: true, supporterHeadRest: true,
    }), ["ready", "relax"], BESIDE),
    one("social-act-shoulder-pat", "a", () => Social.shoulderPat({
      ...TIMING, side: "right", target: { type: "site", entity: "b", site: "shoulderLeft" },
      liftMetres: 0.08, squeezeCurl: 30, nodDegrees: 10,
    }), ["ready", "strokeEnd"]),
    one("social-act-back-rub", "a", () => Social.backRub({
      ...TIMING, hold: 2.5, side: "right",
      target: { type: "site", entity: "b", site: "upperBack" },
      path: Social.BACK_RUBS.circular, face: FACE_OF_B, leanDegrees: 10,
    }), ["rub", "relax"]),
    one("social-act-hand-squeeze", "a", () => Social.handSqueeze({
      ...TIMING, side: "right", partner: "b", hand: "palmRight", squeezes: 2,
      squeezeSeconds: 0.45, curlDegrees: 30, face: FACE_OF_B, nodDegrees: 8,
    }), ["taken", "squeeze1", "eased2", "relax"]),
    pair("social-act-secret-handshake", () => Social.secretHandshake({
      approach: 0.6, withdraw: 0.6, first: FIRST, second: SECOND, width: 0.1,
      beats: [{ beat: "highFive", seconds: 0.35 }, { beat: "backhandSlap", seconds: 0.35 },
        { beat: "fistBump", seconds: 0.35 }],
    }), ["beat1", "beat2", "beat3", "relax"]),
    pair("social-act-dap", () => Social.dap({
      approach: 0.6, withdraw: 0.6, first: FIRST, second: SECOND, width: 0.1,
      leanDegrees: 10, beats: { slap: 0.25, grasp: 0.3, pull: 0.3, pat: 0.4 },
    }), ["slap", "grasp", "pull", "pat"]),
    pair("social-act-chest-bump", () => Social.chestBump({
      first: { to: { x: 0, y: 0, z: 0.2 }, foot: "right", push: 0.3, recover: 0.4 },
      second: { to: { x: 0, y: 0, z: 0.45 }, foot: "right", push: 0.3, recover: 0.4 },
      jumpHeight: Social.CHEST_BUMP_JUMP,
    }), ["takeoff", "touchdown"]),
    pair("social-act-high-five", () => Social.highFive({
      ...TIMING, width: 0.1, participants: FIVE,
    }), ["meet", "rebound"]),
    pair("social-act-help-sit", () => Social.helpSit({
      ...TIMING, helper: FIRST, helped: SECOND, side: "right", settleSeconds: 1.5,
      seat: { type: "site", entity: "chair", site: "seat" },
    }), ["clasp", "seated", "relax"], FACING, [prop("chair", { x: 0, y: 0.45, z: 0.95 }, {
      seat: { x: 0, y: 0, z: 0 },
    })]),
    one("social-act-offer-arm", "a", () => Social.offerArm({
      ...TIMING, side: "right", at: { type: "site", site: "sternum" },
    }), ["ready", "relax"]),
    pair("social-act-walk-alone", () => Social.supportWalkAlone({
      ...TIMING, hold: 3, helped: FIRST, helper: SECOND, route: ROUTE,
      sites: { shoulder: "shoulderRight", wrist: "wristLeft", back: "upperBack" },
    }), ["walk", "release"], BESIDE),
    one("social-act-lift-child", "a", () => Social.liftChild({
      ...TIMING, child: "child", sites: { left: "left", right: "right" },
      frame: { type: "link", link: "chest" },
      pose: { position: { x: 0, y: 0, z: 0.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }), ["gripped", "lifted"], [prop("child", { x: 0, y: 0.6, z: 0.35 }, {
      left: { x: 0.12, y: 0, z: 0 }, right: { x: -0.12, y: 0, z: 0 },
    })]),
    one("social-act-hip-carry", "a", () => Social.hipCarry({
      ...TIMING, hold: 2, infant: "infant", side: "left",
    }), ["held", "relax"], [prop("infant", { x: 0.2, y: 1, z: 0.25 }, {
      back: { x: 0, y: 0.1, z: 0 },
    })]),
    one("social-act-burp", "a", () => Social.burpInfant({
      ...TIMING, hold: 2.8, infant: "infant", crook: "left", back: "back", pats: 4,
      liftMetres: 0.04,
    }), ["ready", "strokeEnd"], [prop("infant", { x: 0.2, y: 1.1, z: 0.25 }, {
      back: { x: 0, y: 0.1, z: 0 },
    })]),
    one("social-act-rock", "a", () => Social.rockToSleep({
      ...TIMING, hold: 3, infant: "infant", crook: "left",
      sway: { amplitude: 0.04, period: 1.6 },
    }), ["held", "relax"], [prop("infant", { x: 0.2, y: 1.1, z: 0.25 }, {
      back: { x: 0, y: 0.1, z: 0 },
    })]),
    one("social-act-crowd", "a", () => Social.crowdNavigate({
      ...TIMING, hold: 3, route: ROUTE, turnSide: "left",
      ...Social.CROWD_TURNS.squeezeThrough,
    }), ["walk", "release"]),
    one("social-act-turn-to-speaker", "a", () => Social.turnToSpeaker({
      hold: 1, withdraw: 0.6, leadSeconds: 0.25, turnSeconds: 0.7, allowFootTurn: true,
      attitude: "attentive", speaker: FACE_OF_B,
    }), ["glance", "turn", "relax"]),
    one("social-act-double-take", "a", () => Social.doubleTake({
      target: FACE_OF_B, awayTarget: { type: "site", entity: "b", site: "soleRight" },
      reactionFace: "surprise", ...Social.DOUBLE_TAKES.dramatic, glanceSeconds: 0.4,
      awaySeconds: 0.5, snapSeconds: 0.25, holdSeconds: 0.8,
    }), ["glance", "away", "snap", "held"]),
    one("social-act-peek", "a", () => Social.peek({
      ...TIMING, hold: Social.COVERT_HOLDS.peek,
      edge: { type: "site", entity: "wall", site: "edge" }, target: FACE_OF_B,
      side: "left", ...Social.PEEK_EXPOSURES.halfHead,
    }), ["ready", "relax"], [prop("wall", { x: 0, y: 1.6, z: 0.35 }, {
      edge: { x: 0, y: 0, z: 0 },
    })]),
    one("social-act-eavesdrop", "a", () => Social.eavesdrop({
      ...TIMING, hold: Social.COVERT_HOLDS.eavesdrop, ear: "left",
      surface: { type: "site", entity: "wall", site: "panel" },
    }), ["ready", "relax"], [prop("wall", { x: 0.3, y: 1.55, z: 0.15 }, {
      panel: { x: 0, y: 0, z: 0 },
    })]),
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
): IMotionFeatureCase {
  return socialActCase({
    name, performers: props === undefined && !name.includes("double") ? FACING : ONE, order,
    ...(props === undefined ? {} : { props }),
    tracks: [["a", action, play]],
  });
}

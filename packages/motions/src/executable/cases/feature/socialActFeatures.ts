import {
  AutoMovieArchetypeInfant,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeWall,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSocial as Social } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import { companyFeatures } from "./companyFeatures";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { rescueFeatures } from "./rescueFeatures";

const { ONE, FACING, BESIDE, at, bystander, fixture, inHand, siteOf, withPartner, world } = socialActCase;
const { other } = AutoMovieMotionHumanSide;

const LOCATION = here();
const TIMING = { approach: 0.7, hold: 1.2, withdraw: 0.6 } as const;
const FIRST = { performer: "a", action: "act" } as const;
const SECOND = { performer: "b", action: "act" } as const;
const FACE_OF_B = siteOf("b", "face");
const ROUTE = { target: world(0, 0, 1.8) };
/** Metres that both of a couple go at least on {@link ROUTE}. */
const WALKED: number = 1.5;
const FIVE = [
  { performer: "a", action: "act", role: "initiator", side: "right" },
  { performer: "b", action: "act", role: "responder", side: "right" },
] as const;
const CARRY = { partners: { bearer: "a", borne: "b" }, lift: 1, hold: 2, setDown: 0.8 } as const;
const X = { x: 1, y: 0, z: 0 } as const;
const Z = { x: 0, y: 0, z: 1 } as const;
/** Behind the first performer, and to the first performer's right. */
const BACK = { x: 0, y: 0, z: -1 } as const;
const RIGHT = { x: -1, y: 0, z: 0 } as const;

/** The survey has no child, so the smallest adult is carried. */
const WITH_SMALL: readonly IMotionFeatureCase.IPerformer[] = [
  ...ONE, { subject: "b", body: "f-small", at: { x: 0, y: 0, z: 0.55 }, yaw: 180 },
];

/** Metres of a hand from the wrist to the tips on the largest body of the survey, rounded up. */
const HAND_LENGTH: number = 0.22;
/** Metres of a hand from palm to back, and of an arm across, on the largest body, rounded up. */
const HAND_THICKNESS: number = 0.04;
const ARM_THICKNESS: number = 0.1;
/** Metres of a nose across at its wings on the largest body, rounded up. */
const NOSE_WIDTH: number = 0.045;
/** Metres of a chest from front to back that every body of the survey exceeds. */
const CHEST_DEPTH: number = 0.1;
/** Metres the hips of somebody on a chair or on the floor lie at least below a standing person's. */
const SEATED_DROP: number = 0.3;

const ROCK = { amplitude: 0.04, period: 1.6 } as const;
/** Seconds the infant is rocked. */
const ROCKED: number = 3;

/** Company and touch: two people each play their own part of one agreement. */
export function socialActFeatures(): readonly IMotionFeatureCase[] {
  const held = See.during("ready", "relax");
  const middle = See.at(See.between("ready", "relax", 0.5));
  const walking = See.during("walk", "release");
  const strolling = See.at(See.between("walk", "release", 0.5));
  return [
    ...(Object.entries(Social.HUGS) as [keyof typeof Social.HUGS, typeof Social.HUGS.warm][]).map(
      ([style, preset]) => pair(`social-act-hug-${style.toLowerCase()}`, () =>
        Social.hug({ ...TIMING, ...preset, first: FIRST, second: SECOND }),
      ["ready", "relax"], {
        performers: style === "oneArm" ? BESIDE : FACING, seen: hugged(preset, style === "oneArm"),
      }),
    ),
    pair("social-act-kiss-cheek", () => [
      Social.cheekKiss({ ...TIMING, partner: "b", cheek: "left", style: Social.KISSES.greeting }),
      kissed(Social.KISSES.greeting),
    ], ["closing", "ready", "relax"], {
      seen: kissing(Social.KISSES.greeting, [["cheekLeft", held]]),
    }),
    pair("social-act-kiss-forehead", () => [
      Social.foreheadKiss({ ...TIMING, partner: "b", style: Social.KISSES.greeting }),
      kissed(Social.KISSES.greeting),
    ], ["closing", "ready", "relax"], {
      seen: kissing(Social.KISSES.greeting, [["forehead", held]]),
    }),
    // One gives both kisses and the other keeps still for them: two mouths cannot lie on
    // each other's cheek at once.
    pair("social-act-kiss-double", () => [
      Social.cheekKiss({
        ...TIMING, partner: "b", cheek: "left", style: Social.KISSES.greeting,
        crossSeconds: Social.KISS_CROSS_SECONDS,
      }),
      kissed(Social.KISSES.greeting, 2 * TIMING.hold + Social.KISS_CROSS_SECONDS),
    ], ["closing", "ready", "leave", "again", "relax"], {
      seen: kissing(Social.KISSES.greeting, [
        ["cheekLeft", See.during("ready", "leave")], ["cheekRight", See.during("again", "relax")],
      ]),
    }),
    pair("social-act-hand-kiss", () => Social.handKiss({
      ...TIMING, ...Social.HAND_KISS, kisser: FIRST, offerer: SECOND,
      side: "right", taking: "right", width: 0.08, style: Social.KISSES.peck,
    }), ["taken", "closing", "ready", "relax"], { seen: [
      See.meets(See.socket("a", "palmRight"), See.socket("b", "palmRight"), See.during("taken", "relax")),
      See.meets(["a", "mouth"], ["b", "handBackRight"], held),
      // The hand comes up from the waist to the chest while the head comes down to it.
      See.lifts(["b", "palmRight"], See.event("taken"), See.event("ready"), 0.1),
      See.past(["b", "palmRight"], ["b", "abdomen"], See.UP, held),
      See.tips("a", "hips", Social.HAND_KISS.bowDegrees, middle),
      See.shows("a", "mouthPucker", Social.KISSES.peck.pucker, held),
      ...See.shuts("a", held),
    ] }),
    ...(["tender", "passionate"] as const).map((style) => pair(
      style === "tender" ? "social-act-lip-kiss" : `social-act-lip-kiss-${style}`,
      () => [
        Social.lipKiss({ ...TIMING, partner: "b", style: Social.KISSES[style] }),
        kissed(Social.KISSES[style]),
      ], ["closing", "ready", "relax"], {
        performers: withPartner(0, 0.45, 180), seen: [
          ...kissing(Social.KISSES[style], [["mouth", held]]),
          // The noses lie beside each other and not in each other.
          See.apart(["a", "nose"], ["b", "nose"], held, { minimum: NOSE_WIDTH / 2 }),
        ],
      },
    )),
    // The gap of the voice stands out of the ear.
    pair("social-act-whisper-listen", () => [
      Social.whisper({ ...TIMING, partner: "b", ear: "left", shield: "left", offset: at(0, 0.03, 0) }),
      Social.whisperListen({ ...TIMING, toward: siteOf("a", "face"),
        angle: 8, tilt: { toward: "right", degrees: 8 } }),
    ], ["ready", "relax"], { seen: [
      See.clearance(["a", "mouth"], ["b", "earLeft"], held, 0.03),
      See.past(["a", "palmLeft"], ["a", "mouth"], X, held, { minimum: 0.45, per: HAND_BREADTHS }),
      // Hollow, not the flat of the hand.
      See.bends("a", "leftMiddleIntermediate", 10, held),
      See.apart(["a", "palmLeft"], ["a", "mouth"], held, { maximum: HAND_LENGTH }),
      See.tips("b", "chest", 8, middle),
      See.past(["b", "cheekLeft"], ["b", "cheekRight"], See.UP, middle, Tolerance.FILM_SITE),
    ] }),
    pair("social-act-pinky", () => [
      Social.pinkyPromise({ ...TIMING, ...Social.PINKY_PROMISE,
        participants: FIVE, role: "initiator" }),
      Social.pinkyPromise({ ...TIMING, ...Social.PINKY_PROMISE,
        participants: FIVE, role: "responder" }),
    ], ["meet", "stamp", "pressed", "rebound"], { seen: [
      See.meets(["a", "littlePadRight"], ["b", "littlePadRight"], See.during("meet", "rebound")),
      See.meets(["a", "thumbPadRight"], ["b", "thumbPadRight"], See.during("pressed", "rebound")),
      ...Array.from({ length: Social.PINKY_PROMISE.seal.bounces }, (_, i) => See.lifts(
        ["a", "littlePadRight"], See.event("meet"),
        See.between("meet", "stamp", (i + 0.5) / Social.PINKY_PROMISE.seal.bounces),
        -Social.PINKY_PROMISE.seal.amplitudeMetres,
      )),
    ] }),
    // Wrapped fingers end on the other hand. Loose ones hang as at rest, whatever they are near.
    ...(["palmToPalm", "looseFingers"] as const).map((fingers) => pair(
      `social-act-hand-hold-${fingers === "palmToPalm" ? "wrapped" : "loose"}`,
      () => Social.handHold({
        ...TIMING, first: FIRST, second: SECOND, side: "right", width: 0.08, fingers: Social.HAND_HOLDS[fingers],
      }), ["joined", "relax"], { performers: BESIDE, seen: [
        See.meets(See.socket("a", "palmRight"), See.socket("b", "palmLeft"), held),
        ...(fingers === "palmToPalm" ? [
          See.bends("a", "rightMiddleProximal", 20, middle, See.event("start")),
          See.bends("b", "leftMiddleProximal", 20, middle, See.event("start")),
        ] : [
          { type: "bend", subject: "a", bone: "rightMiddleProximal", axis: "flexion", during: middle,
            since: See.event("start"), minimum: -Tolerance.FILM_REFINEMENT_ANGLE, maximum: Tolerance.FILM_REFINEMENT_ANGLE },
        ] satisfies IMotionFeaturePromise[]),
      ] },
    )),
    // The two hands' fingers lie in turn from the thumbs down, whichever hand begins the row.
    ...(["first", "second"] as const).map((outermost) => pair(`social-act-hand-hold-laced-${outermost}`,
      () => Social.handHold({
        ...TIMING, first: FIRST, second: SECOND, side: "right", width: 0.08,
        fingers: { ...Social.HAND_HOLDS.interlacedFingers, outermost },
      }), ["joined", "relax"], { performers: BESIDE, seen: [
        See.meets(See.socket("a", "palmRight"), See.socket("b", "palmLeft"), held),
        ...laced(outermost === "first" ? ["a", "right", "b", "left"] : ["b", "left", "a", "right"], held),
      ] })),
    handHolding("social-act-hand-hold", "right"),
    handHolding("social-act-hand-hold-left", "left"),
    pair("social-act-hand-walk", () => Social.handHoldWalk({
      ...TIMING, hold: 3, lead: FIRST, follow: SECOND, route: ROUTE, side: "right",
      fingers: Social.HAND_HOLDS.palmToPalm,
    }), ["walk", "release"], { performers: BESIDE, seen: [
      ...strolled(),
      See.holds("a", "rightHand", "b", walking), See.holds("b", "leftHand", "a", walking),
    ] }),
    pair("social-act-arm-in-arm", () => Social.armInArmWalk({
      ...TIMING, hold: 3, host: FIRST, guest: SECOND, route: ROUTE, side: "right",
    }), ["walk", "release"], { performers: BESIDE, seen: [
      ...strolled(),
      See.meets(["a", "palmRight"], ["a", "abdomen"], walking),
      See.holds("a", "rightLowerArm", "b", walking),
      See.holds("b", "leftLowerArm", "a", walking), See.holds("b", "leftHand", "a", walking),
    ] }),
    // A taller and a shorter head come to the same shoulder without a word about their size.
    ...(["m-tall", "f-small"] as const).map((body) => pair(`social-act-head-on-shoulder-${body}`, () =>
      Social.headOnShoulder({
        ...TIMING, ...Social.HEAD_ON_SHOULDER, rester: FIRST, supporter: SECOND,
        shoulder: "left", armAround: false, supporterHeadRest: false,
      }), ["ready", "relax"], {
        performers: BESIDE.map((row) => row.subject === "a" ? { ...row, body } : row), seen: [
          See.meets(["a", "cheekRight"], ["b", "shoulderLeft"], held),
        ],
      })),
    pair("social-act-head-on-shoulder", () => Social.headOnShoulder({
      ...TIMING, ...Social.HEAD_ON_SHOULDER, rester: FIRST, supporter: SECOND,
      shoulder: "left", armAround: true, supporterHeadRest: true, lean: { trunkDegrees: 11, headDegrees: 20 },
    }), ["ready", "relax"], { performers: BESIDE, seen: [
      See.meets(["a", "cheekRight"], ["b", "shoulderLeft"], held),
      See.meets(["b", "palmLeft"], ["a", "shoulderLeft"], held),
      See.meets(["b", "cheekLeft"], ["a", "crown"], held),
      See.leansTo("a", RIGHT, middle),
    ] }),
    one("social-act-shoulder-pat", () => Social.shoulderPat({
      ...TIMING, count: 2, side: "right", target: siteOf("b", "shoulderLeft"),
      liftMetres: 0.08, squeeze: { curlDegrees: 30, seconds: 0.4 }, nodDegrees: 10,
    }), ["ready", "squeeze", "strokeEnd"], { performers: FACING, seen: [
      ...See.pats(["a", "palmRight"], ["b", "shoulderLeft"], "ready", "squeeze", { count: 2, liftMetres: 0.08 }),
      See.meets(["a", "palmRight"], ["b", "shoulderLeft"], See.during("squeeze", "strokeEnd")),
      // The fingers close on the shoulder, by more than a film can hide.
      See.bends("a", "rightIndexProximal", 2 * Tolerance.FILM_REFINEMENT_ANGLE,
        See.at(See.between("squeeze", "strokeEnd", 0.5)), See.event("squeeze")),
      See.nods("a", "ready", "strokeEnd", 10),
    ] }),
    ...(["circular", "vertical"] as const).map((rub) => one(
      rub === "circular" ? "social-act-back-rub" : `social-act-back-rub-${rub}`,
      () => Social.backRub({
        approach: 0.7, withdraw: 0.6, side: "right", target: siteOf("b", "upperBack"),
        rub: Social.BACK_RUBS[rub], leanDegrees: 10,
      }), ["rub", "relax"], { performers: withPartner(0, 0.5, 0), seen: [
        ...(rub === "circular"
          ? See.rounds(["a", "palmRight"], ["b", "upperBack"], "rub", "relax", Social.BACK_RUBS.circular.path)
          : stroked()),
        See.tips("a", "chest", 10, See.at(See.between("rub", "relax", 0.5))),
      ] },
    )),
    // The left hand of someone face to face hangs before the right one.
    one("social-act-hand-squeeze", () => Social.handSqueeze({
      ...TIMING, side: "right", partner: "b", hand: "left", on: "handBack",
      accent: { ...Social.HAND_ACCENTS.squeeze, count: 2 }, nodDegrees: 8,
    }), ["taken", "press1", "eased1", "press2", "eased2", "relax"], { performers: FACING, seen: [
      See.meets(["a", "palmRight"], ["b", "handBackLeft"], See.during("taken", "relax")),
      See.bends("a", "rightIndexIntermediate", 15, See.at("eased1"), See.event("press1")),
      See.bends("a", "rightIndexIntermediate", 15, See.at("eased2"), See.event("press2")),
      See.nods("a", "taken", "relax", 8),
    ] }),
    pair("social-act-secret-handshake", () => Social.secretHandshake({
      approach: 0.6, withdraw: 0.6, first: FIRST, second: SECOND, side: "right", width: 0.1,
      beats: [
        { beat: Social.HAND_BEATS.highFive, seconds: 0.35 },
        { beat: Social.HAND_BEATS.backhandSlap, seconds: 0.35 },
        { beat: Social.HAND_BEATS.fistBump, seconds: 0.35 },
        { beat: Social.HAND_BEATS.dap, seconds: 0.35 },
        // A beat of one's own: the second pats the first on the shoulder.
        { beat: { type: "tap", surface: "palm", on: "shoulder" }, seconds: 0.4 },
      ],
    }), ["beat1", "beat2", "beat3", "beat4", "beat5", "relax"], { seen: [
      See.meets(["b", "palmRight"], ["a", "shoulderRight"], See.at("beat5")),
      See.meets(See.socket("a", "palmRight"), See.socket("b", "palmRight"), See.at("beat1")),
      See.meets(["a", "handBackRight"], ["b", "handBackRight"], See.at("beat2")),
      See.meets(See.socket("a", "fistRight"), See.socket("b", "fistRight"), See.at("beat3")),
      See.meets(See.socket("a", "palmRight"), See.socket("b", "palmRight"), See.at("beat4")),
    ] }),
    // Two other beats let the hand open before the snap folds it again.
    pair("social-act-secret-handshake-left", () => Social.secretHandshake({
      approach: 0.6, withdraw: 0.6, first: FIRST, second: SECOND, side: "left", width: 0.1,
      beats: [
        { beat: Social.HAND_BEATS.fistBump, seconds: 0.35 },
        { beat: Social.HAND_BEATS.explode, seconds: 0.2 },
        { beat: Social.HAND_BEATS.lowFive, seconds: 0.4 },
        { beat: Social.HAND_BEATS.elbowBump, seconds: 0.4 },
        { beat: Social.HAND_BEATS.fingerSnap, seconds: 0.3 },
      ],
    }), ["beat1", "beat2", "beat2Open", "beat3", "beat4", "beat5", "beat5Open", "relax"], { seen: [
      See.meets(See.socket("a", "fistLeft"), See.socket("b", "fistLeft"), See.at("beat1")),
      See.meets(See.socket("a", "palmLeft"), See.socket("b", "palmLeft"), See.at("beat3")),
      See.meets(["a", "elbowLeft"], ["b", "elbowLeft"], See.at("beat4")),
      ...["a", "b"].flatMap((who) => [
        See.bends(who, "leftIndexIntermediate", -90, See.at("beat3"), See.event("beat2Open")),
        See.bends(who, "leftMiddleProximal", 30, See.at("relax"), See.event("beat5Open")),
      ]),
    ] }),
    dapping("social-act-dap", "right"),
    dapping("social-act-dap-left", "left"),
    pair("social-act-chest-bump", () => Social.chestBump({
      ...Social.CHEST_BUMP, pump: "right",
      first: { partner: "b", to: { x: 0, y: 0, z: 0.2 }, foot: "right", push: 0.3, recover: 0.4 },
      second: { partner: "a", to: { x: 0, y: 0, z: 0.45 }, foot: "right", push: 0.3, recover: 0.4 },
    }), ["takeoff", "bump", "touchdown"], { seen: [
      See.meets(["a", "sternum"], ["b", "sternum"], See.at("bump")),
      ...([["a", 0.2, Z], ["b", 0.45, BACK]] as const).flatMap(([who, mark, facing]) => [
        See.flies(who, See.at("bump")),
        See.lifts(See.root(who), See.event("takeoff"), See.event("bump"), Social.CHEST_BUMP.jumpHeight),
        See.arrives(who, 0, mark, See.at("touchdown")),
        // Nobody turns round in the air.
        See.past([who, "sternum"], [who, "upperBack"], facing, See.at("bump", "touchdown"), CHEST_DEPTH),
        See.past(See.socket(who, "fistRight"), [who, "shoulderRight"], See.UP,
          See.at(See.between("touchdown", "settled", 0.5))),
      ]),
    ] }),
    pair("social-act-high-five", () => Social.highFive({
      ...TIMING, width: 0.1, participants: FIVE,
    }), ["meet", "rebound"], { seen: [
      See.meets(See.socket("a", "palmRight"), See.socket("b", "palmRight"), See.at("meet")),
      See.past(["a", "palmRight"], ["a", "chin"], See.UP, See.at("meet")),
    ] }),
    // The chair's front edge stands just behind the heels of the one who sits.
    pair("social-act-help-sit", () => Social.helpSit({
      ...TIMING, helper: FIRST, helped: SECOND, elbow: "left", settleSeconds: 1.5,
      crouch: Social.HELP_SIT_CROUCH, seat: siteOf("chair", "seat"),
    }), ["steadied", "contact", "seated"], { props: () => [chair()], seen: [
      See.meets(["a", "palmRight"], ["b", "elbowLeft"], See.during("steadied", "seated")),
      See.meets(["a", "palmLeft"], ["b", "upperBack"], See.during("steadied", "seated")),
      ...See.crouches("a", Social.HELP_SIT_CROUCH.kneeDegrees, See.at("contact")),
      See.holds("b", "seat", "chair", See.at("seated")),
      { type: "end", subject: "b", base: "seated" },
    ] }),
    helpingUp("social-act-help-up-seat", { type: "seat" }, AutoMovieMotionHumanEveryday.sit({
      descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "chair", point: "seat" },
    }), [chair()]),
    helpingUp("social-act-help-up-floor", {
      type: "floor", lead: "right", gatherSeconds: 0.7, postures: Social.HELP_POSTURES,
    }, AutoMovieMotionHumanFloor.sitCrossLegged({
      side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5,
    }), []),
    // The guest stands 30 degrees to the host's right.
    one("social-act-offer-arm", () => Social.offerArm({
      ...TIMING, side: "right", toward: FACE_OF_B, nodDegrees: 8,
    }), ["ready", "relax"], { performers: withPartner(-0.5, 0.87, 180), seen: [
      See.meets(["a", "palmRight"], ["a", "abdomen"], held),
      { type: "aim", subject: "a", bone: "chest", at: See.joint("b", "chest"), during: middle, maximum: Tolerance.FILM_SITE_ATTITUDE },
      // Room for the guest's arm between the elbow and the ribs.
      See.apart(["a", "elbowRight"], ["a", "ribsRight"], held, { minimum: ARM_THICKNESS }),
      See.nods("a", "ready", "relax", 8),
    ] }),
    ...(["right", "left"] as const).map((side) => pair(
      side === "right" ? "social-act-walk-alone" : "social-act-walk-alone-left",
      () => Social.supportWalkAlone({ ...TIMING, hold: 3, helped: FIRST, helper: SECOND, route: ROUTE, side }),
      ["walk", "release"], { performers: withPartner(side === "right" ? -0.45 : 0.45, 0, 0), seen: [
        ...strolled(),
        See.holds("a", side === "right" ? "rightLowerArm" : "leftLowerArm", "b", walking),
        See.holds("b", "rightHand", "a", walking), See.holds("b", "leftHand", "a", walking),
      ] },
    )),
    ...rescueFeatures(),
    ...companyFeatures(),
    pair("social-act-lift-child", () => Social.liftChild(CARRY), ["held", "setDown"], {
      performers: WITH_SMALL, seen: [
        ...carried(["b", "abdomen"], ["a", "sternum"]),
        See.holds("a", "leftHand", "b", See.during("held", "setDown")),
        See.holds("a", "rightHand", "b", See.during("held", "setDown")),
      ],
    }),
    ...(["left", "right"] as const).map((side) => pair(
      side === "left" ? "social-act-hip-carry" : "social-act-hip-carry-right",
      () => Social.hipCarry({ ...CARRY, side, leanDegrees: Social.HIP_CARRY_LEAN_DEGREES }),
      ["held", "setDown"], { performers: WITH_SMALL, seen: [
        ...(side === "left" ? carried(["b", "thighInnerLeft"], ["a", "hipLeft"])
          : carried(["b", "thighInnerRight"], ["a", "hipRight"])),
        See.holds("a", See.hand(side), "b", See.during("held", "setDown")),
        // The bearer's trunk goes to the empty side.
        See.leansTo("a", side === "left" ? RIGHT : X, See.at(See.between("held", "setDown", 0.5))),
      ] },
    )),
    one("social-act-burp", () => Social.burpInfant({
      approach: 0.7, withdraw: 0.6, infant: "infant", shoulder: "left",
      pats: { count: 4, cycleSeconds: Social.BURP_PAT_SECONDS, liftMetres: 0.04 },
    }), ["patting", "relax"], { props: () => [infant()], seen: [
      See.carries("a", "infant", See.during("start", "end")),
      See.meets(See.siteOf("infant", "mouth"), ["a", "shoulderLeft"], See.during("patting", "relax")),
      // Upright: the head is above the seat by more than half of the bundle.
      See.past(See.siteOf("infant", "head"), See.siteOf("infant", "seat"), See.UP,
        See.during("patting", "relax"), INFANT.length / 2),
      ...See.pats(["a", "palmRight"], See.siteOf("infant", "back"), "patting", "relax", { count: 4, liftMetres: 0.04 }),
    ] }),
    // The bundle is out at one side after a quarter of a sway and at the other after three.
    one("social-act-rock", () => Social.rockToSleep({
      ...TIMING, hold: ROCKED, infant: "infant", crook: "left", sway: ROCK,
    }), ["held", "relax"], { props: () => [infant()], seen: [
      See.carries("a", "infant", See.during("start", "end")),
      See.meets(["a", "palmRight"], See.siteOf("infant", "nape"), See.during("held", "relax")),
      {
        type: "travel", point: See.siteOf("infant", "nape"), measure: "floor",
        from: See.between("held", "relax", 0.25 * ROCK.period / ROCKED),
        to: See.between("held", "relax", 0.75 * ROCK.period / ROCKED),
        minimum: 2 * ROCK.amplitude - Tolerance.FILM_SITE,
      },
    ] }),
    // Two people talk across the way, 0.9 m from one's middle to the other's.
    one("social-act-crowd", () => Social.crowdNavigate({
      ...TIMING, hold: 3, route: { ...ROUTE, facing: { type: "yaw", yaw: -70 }, elbows: 0 },
      way: { mode: "squeezeThrough", lead: "left", nods: { count: 2, degrees: 8 } },
    }), ["walk", "release"], { performers: [
      ...withPartner(-0.45, 0.9, 90),
      { subject: "c", body: "m-average", at: { x: 0.45, y: 0, z: 0.9 }, yaw: -90 },
    ], seen: [
      See.arrives("a", 0, 1.8, See.at("release")),
      // Side on, the leading palm first and the other at the waist.
      See.past(["a", "hipLeft"], ["a", "hipRight"], Z, strolling, { minimum: 1.15, per: HAND_BREADTHS }),
      See.past(["a", "palmLeft"], ["a", "shoulderLeft"], Z, walking),
      See.meets(["a", "palmRight"], ["a", "abdomen"], walking),
      See.bends("a", "head", 8,
        See.at(See.between("walk", "release", 0.25), See.between("walk", "release", 0.75)), See.event("walk")),
      // Neither front nor back comes nearer to somebody than a hand is thick.
      See.apart(["a", "sternum"], ["b", "sternum"], walking, { minimum: HAND_THICKNESS }),
      See.apart(["a", "upperBack"], ["c", "sternum"], walking, { minimum: HAND_THICKNESS }),
    ] }),
    // Somebody comes by on the left.
    one("social-act-crowd-yield", () => Social.crowdNavigate({
      ...TIMING, hold: 1.5, route: { target: world(-0.4, 0, 0), facing: "entry" },
      way: { mode: "yieldAside", from: "left", turnDegrees: 30, nodDegrees: 8 },
    }), ["walk", "release"], { performers: withPartner(0.5, 0.9, 180), seen: [
      See.arrives("a", -0.4, 0, See.at("release")),
      See.past(["a", "shoulderRight"], ["a", "shoulderLeft"], Z, strolling, { minimum: 1.15, per: HAND_BREADTHS }),
      See.nods("a", "walk", "release", 8),
    ] }),
    one("social-act-crowd-push", () => Social.crowdNavigate({
      ...TIMING, hold: 3, route: ROUTE, way: { mode: "pushThrough", lead: "right", leanDegrees: 8 },
    }), ["walk", "release"], { seen: [
      See.arrives("a", 0, 1.8, See.at("release")),
      See.meets(["a", "palmRight"], ["a", "shoulderLeft"], walking),
      See.leansTo("a", Z, strolling),
    ] }),
    one("social-act-turn-to-speaker", () => Social.turnToSpeaker({
      hold: 1, withdraw: 0.6, leadSeconds: 0.25, shutSeconds: 0.1, turnSeconds: 0.7, body: "pivot",
      attitude: Social.ATTITUDES.attentive, speaker: FACE_OF_B,
    }), ["glance", "shut", "turn", "held", "relax"], { performers: withPartner(1.2, 0.2, -90), seen: [
      ...See.shuts("a", See.at("shut")),
      // The eyes are there while the hips still face ahead, and the hips follow.
      ...See.watches("a", ["b", "face"], See.at("turn")),
      {
        type: "aim", subject: "a", bone: "hips", at: See.joint("b", "hips"), during: See.at("turn"),
        minimum: Math.atan2(1.2, 0.2) * 180 / Math.PI - Tolerance.FILM_SITE_ATTITUDE,
      },
      ...See.watches("a", ["b", "face"], See.during("held", "relax")),
      {
        type: "aim", subject: "a", bone: "hips", at: See.joint("b", "hips"), during: See.at("held"),
        maximum: Tolerance.FILM_SITE_ATTITUDE,
      },
      ...See.wears("a", Social.ATTITUDES.attentive, See.during("held", "relax")),
    ] }),
    // Somebody at 45 degrees is within the turn of the spine, so the feet stay.
    one("social-act-turn-to-speaker-feet-kept", () => Social.turnToSpeaker({
      hold: 1, withdraw: 0.6, leadSeconds: 0.25, shutSeconds: 0.1, turnSeconds: 0.7, body: "spine",
      attitude: Social.ATTITUDES.warm, speaker: FACE_OF_B,
    }), ["glance", "shut", "turn", "held", "relax"], { performers: withPartner(0.9, 0.9, -135), seen: [
      ...See.watches("a", ["b", "face"], See.during("held", "relax")),
      { type: "aim", subject: "a", bone: "chest", at: See.joint("b", "chest"), during: See.at("held"), maximum: Tolerance.FILM_SITE_ATTITUDE },
      ...(["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
        type: "contact", part, open: true, during: See.during("start", "end"),
      })),
      ...See.wears("a", Social.ATTITUDES.warm, See.during("held", "relax")),
    ] }),
    // Both come half the way before they close the arms.
    pair("social-act-hug-from-afar", () => Social.hug({
      ...TIMING, approach: 1.4, first: FIRST, second: SECOND, steps: {
        first: { target: world(0, 0, 0.3) }, second: { target: world(0, 0, 0.8, 180) },
      },
    }), ["ready", "relax"], { performers: withPartner(0, 1.1, 180), seen: [
      See.arrives("a", 0, 0.3, See.at("ready")), See.arrives("b", 0, 0.8, See.at("ready")),
      ...BACK_PALMS.flatMap(({ side, on }) => [
        See.meets(["a", palm(side)], ["b", on], held), See.meets(["b", palm(side)], ["a", on], held),
      ]),
    ] }),
    one("social-act-double-take", () => Social.doubleTake({
      ...Social.DOUBLE_TAKE_SECONDS, target: FACE_OF_B, awayTarget: siteOf("b", "soleRight"),
      face: Social.DOUBLE_TAKE_FACES.surprise, holdSeconds: 0.8,
      overshootDegrees: 8, recoilDegrees: 5,
    }), ["glance", "away", "beat", "shut", "snap", "held", "settled", "relax"], {
      performers: withPartner(0.5, 1.6, 180), seen: [
        ...See.watches("a", ["b", "face"], See.at("away")),
        ...See.watches("a", ["b", "soleRight"], See.at("beat")),
        ...See.shuts("a", See.at("shut")),
        // The head goes past what it saw and comes back onto it.
        {
          type: "bend", subject: "a", bone: "head", axis: "twist", since: See.event("settled"),
          during: See.at("held"), minimum: 8 - Tolerance.FILM_REFINEMENT_ANGLE,
        },
        ...See.watches("a", ["b", "face"], See.during("settled", "relax")),
        ...See.wears("a", Social.DOUBLE_TAKE_FACES.surprise, See.during("settled", "relax")),
        See.leansTo("a", BACK, See.at("settled")),
      ],
    }),
    // The partition's back is 0.29 m ahead and covers the whole body to its +X end.
    one("social-act-peek", () => Social.peek({
      ...TIMING, hold: Social.COVERT_SECONDS.peek, withdraw: Social.COVERT_SECONDS.duckBack,
      edge: world(COVER_EDGE, 1.6, 0.2), target: FACE_OF_B, side: "left",
      hand: { side: "right", on: world(-0.15, 1.35, 0.29, -90, X) },
      exposureMetres: Social.PEEK_EXPOSURES.halfHead,
    }), ["ready", "relax"], {
      performers: withPartner(0, 2.5, 180), props: () => [partition(at(COVER_EDGE - PARTITION_LENGTH / 2, 0, 0.35))], seen: [
        See.meets(["a", "cheekLeft"], See.world(COVER_EDGE + Social.PEEK_EXPOSURES.halfHead, 1.6, 0.2), held),
        See.meets(["a", "palmRight"], See.world(-0.15, 1.35, 0.29), held),
        ...See.watches("a", ["b", "face"], middle),
        // Before and after it the head is behind the edge.
        See.past(See.world(COVER_EDGE, 1.6, 0.2), ["a", "cheekLeft"], X, See.at("start", "end")),
        // The hips and the feet stay behind it all the while.
        ...(["hipLeft", "soleLeft"] as const).map((region) =>
          See.past(See.world(COVER_EDGE, 1, 0.2), ["a", region], X, See.during("start", "end"))),
      ],
    }),
    // The partition's face is 0.29 m to the performer's left.
    one("social-act-eavesdrop", () => Social.eavesdrop({
      ...TIMING, hold: Social.COVERT_SECONDS.eavesdrop, ear: "left",
      surface: world(0.29, 1.6, 0, 90, Z), palm: { side: "left", on: world(0.29, 1.4, 0.3, 90, Z) },
    }), ["ready", "relax"], { props: () => [partition(at(0.35, 0, 0.2, -90))], seen: [
      See.meets(["a", "earLeft"], See.world(0.29, 1.6, 0), held),
      See.meets(["a", "palmLeft"], See.world(0.29, 1.4, 0.3), held),
    ] }),
  ];
}

/** Where the palms lie when a hug states no arms. */
const BACK_PALMS = [
  { side: "right", on: "upperBack" }, { side: "left", on: "lowerBack" },
] as const satisfies readonly Social.IHugArm[];

function palm(side: AutoMovieHumanSide): "palmLeft" | "palmRight" {
  return side === "left" ? "palmLeft" : "palmRight";
}

function shoulder(side: AutoMovieHumanSide): "shoulderLeft" | "shoulderRight" {
  return side === "left" ? "shoulderLeft" : "shoulderRight";
}

/** What a hug of this style shows: every arm where the style lays it, the gap, the heads and the rocking. */
function hugged(style: Social.IHugStyle, beside: boolean): readonly IMotionFeaturePromise[] {
  const span = See.during("ready", "relax");
  const middle = See.at(See.between("ready", "relax", 0.5));
  const { chestGapMetres, headSide, leanDegrees, pats, rub, sway } = style;
  const seen: IMotionFeaturePromise[] = [];
  for (const [role, who, whom] of [["first", "a", "b"], ["second", "b", "a"]] as const) {
    const arms: readonly Social.IHugArm[] = style.arms?.[role] ?? BACK_PALMS;
    for (const [i, { side, on, along }] of arms.entries()) {
      const hand: See.Skin = [who, palm(side)];
      if (role === "first" && rub?.side === side) seen.push(...rubbed(hand, [whom, on], rub.path));
      else if (pats !== undefined && i === 0) seen.push(...See.pats(hand, [whom, on], "ready", "relax", pats));
      else seen.push(See.meets(hand, [whom, on], span));
      if (along !== undefined)
        seen.push(See.holds(who, side === "left" ? "leftLowerArm" : "rightLowerArm", whom, span));
    }
    if (headSide !== undefined)
      seen.push(See.meets(
        [who, headSide === "left" ? "cheekRight" : "cheekLeft"], [whom, shoulder(other(headSide))], span,
      ));
    if (leanDegrees !== undefined)
      seen.push(beside ? See.leansTo(who, who === "a" ? RIGHT : X, middle)
        : See.tips(who, "hips", leanDegrees, middle));
    // From one side of the first rock to the other the spine goes over by at least the stated angle.
    if (sway !== undefined)
      seen.push({
        type: "bend", subject: who, bone: "spine", axis: "abduction",
        since: See.between("ready", "relax", 0.25 / sway.count),
        during: See.at(See.between("ready", "relax", 0.75 / sway.count)),
        ...(role === "first" ? { maximum: -sway.degrees } : { minimum: sway.degrees }),
      });
  }
  if (chestGapMetres !== undefined)
    seen.push(See.clearance(["a", "sternum"], ["b", "sternum"], span, chestGapMetres));
  return seen;
}

/** The styles rub in circles that state their rounds. */
function rubbed(
  hand: See.Skin, on: See.Skin, path: NonNullable<Social.IHugStyle["rub"]>["path"],
): readonly IMotionFeaturePromise[] {
  if (path.type !== "circle" || typeof path.radius !== "number" || typeof path.turns !== "number")
    throw new Error("A rubbing hug states the radius and the rounds of its circle.");
  return See.rounds(hand, on, "ready", "relax", { radius: path.radius, turns: path.turns });
}

/** What a kiss of this style shows: the mouth on each place, both faces and the framing hands. */
function kissing(
  style: Social.IKissStyle, places: readonly (readonly [See.Skin[1], IMotionFeatureCase.Span])[],
): readonly IMotionFeaturePromise[] {
  const span = See.during("ready", "relax");
  const middle = See.at(See.between("ready", "relax", 0.5));
  const framing = style.framing === undefined ? undefined : Social.KISS_FRAMINGS[style.framing];
  return [
    ...places.map(([region, during]) => See.meets(["a", "mouth"], ["b", region], during)),
    See.shows("a", "mouthPucker", style.pucker, span),
    ...See.shuts("a", span), ...See.shuts("b", span),
    See.bends("b", "head", Social.KISSED_CHIN_DEGREES, middle, See.event("start")),
    ...(framing === undefined ? [] : [
      See.meets(["a", "palmLeft"], ["b", framing.left], span),
      See.meets(["a", "palmRight"], ["b", framing.right], span),
    ]),
    // The head rolls to its left, so its right cheek is the higher one.
    ...(style.tiltDegrees === undefined ? []
      : [See.past(["a", "cheekRight"], ["a", "cheekLeft"], See.UP, middle, Tolerance.FILM_SITE)]),
  ];
}

/** The first performer comes to the end of the route and the second goes along. */
function strolled(): readonly IMotionFeaturePromise[] {
  return [
    See.arrives("a", 0, 1.8, See.at("release")),
    See.walks("a", "walk", "release", WALKED), See.walks("b", "walk", "release", WALKED),
  ];
}

/** The palm goes from one end of the upright stroke to the other, once a stroke. */
function stroked(): readonly IMotionFeaturePromise[] {
  const { points } = Social.BACK_RUBS.vertical.path;
  const strokes = points.length - 1;
  return Array.from({ length: strokes }, (_, i): IMotionFeaturePromise => ({
    type: "travel", point: See.point(["a", "palmRight"]),
    from: See.between("rub", "relax", i / strokes), to: See.between("rub", "relax", (i + 1) / strokes),
    minimum: Math.abs(points[i + 1]!.z - points[i]!.z) - 2 * Tolerance.FILM_SITE,
  }));
}

/** The borne person is off the floor at the bearer's side until set down, and stands again at the end. */
function carried(rests: See.Skin, on: See.Skin): readonly IMotionFeaturePromise[] {
  const span = See.during("held", "setDown");
  return [See.meets(rests, on, span), See.flies("b", span), See.lands("b", See.at("end"))];
}

/** The middle joints of the fingers of two upright hands lie below each other, one of each hand in turn. */
function laced(
  [upper, upperSide, lower, lowerSide]: readonly [string, AutoMovieHumanSide, string, AutoMovieHumanSide],
  span: IMotionFeatureCase.Span,
): readonly IMotionFeaturePromise[] {
  const row = (["Index", "Middle", "Ring", "Little"] as const).flatMap((finger) => [
    See.joint(upper, `${upperSide}${finger}Intermediate`), See.joint(lower, `${lowerSide}${finger}Intermediate`),
  ]);
  return row.slice(1).map((below, i) => See.past(row[i]!, below, See.UP, span, Tolerance.FILM_SITE));
}

/** The hand of one side takes the other hand of a partner who stands there, and presses it. */
function handHolding(name: string, side: AutoMovieHumanSide): IMotionFeatureCase {
  const given = other(side);
  const squeezes = side === "right";
  const pressed = ([["a", side], ["b", given]] as const).map(([who, hand]) => squeezes
    ? See.bends(who, `${hand}IndexIntermediate`, 10, See.at("eased1"), See.event("press1"))
    : See.bends(who, `${hand}ThumbDistal`, 20, See.at("eased1"), See.event("press1")));
  return pair(name, () => Social.handHold({
    ...TIMING, first: FIRST, second: SECOND, side,
    width: 0.08,
    fingers: {
      type: "pulsed", digits: Social.LACED_DIGITS,
      accent: squeezes ? Social.HAND_ACCENTS.squeeze : Social.HAND_ACCENTS.thumbStroke,
    },
  }), ["joined", "press1", "eased1", "relax"], {
    performers: withPartner(side === "right" ? -0.45 : 0.45, 0, 0), seen: [
      See.meets(See.socket("a", palm(side)), See.socket("b", palm(given)), See.during("joined", "relax")),
      ...pressed,
    ],
  });
}

/** The hands of one side stay joined while the other ones pat the backs. */
function dapping(name: string, side: AutoMovieHumanSide): IMotionFeatureCase {
  const pats = { count: 2, cycleSeconds: 0.4, liftMetres: 0.05 } as const;
  const leanDegrees = 10;
  return pair(name, () => Social.dap({
    approach: 0.6, withdraw: 0.6, first: FIRST, second: SECOND, side, width: 0.1,
    leanDegrees, beats: { slap: 0.25, grasp: 0.3, pull: 0.3 }, pats,
  }), ["slap", "grasp", "pull", "pat", "relax"], { seen: [
    See.meets(See.socket("a", palm(side)), See.socket("b", palm(side)), See.during("slap", "relax")),
    See.meets(["a", shoulder(side)], ["b", shoulder(side)], See.during("pat", "relax")),
    ...([["a", "b"], ["b", "a"]] as const).flatMap(([who, whom]) => [
      ...See.pats([who, palm(other(side))], [whom, "upperBack"], "pat", "relax", pats),
      See.tips(who, "hips", leanDegrees, See.at(See.between("pat", "relax", 0.5))),
    ]),
  ] });
}

/** Somebody who sits is pulled up by one hand, and the helper leans back against the weight. */
function helpingUp(
  name: string, from: Social.IHelp["from"], before: IAutoMovieMotionHumanPlay,
  props: IAutoMovieMotionPerformance.IProp[],
): IMotionFeatureCase {
  const lifting = See.during("clasp", "standing");
  const help = () => Social.helpUp({
    ...TIMING, helper: FIRST, helped: SECOND, side: "right", counter: Social.HELP_COUNTER, from,
  });
  return socialActCase({
    name, performers: withPartner(0, 0.75, 180), props,
    order: ["clasp", ...(from.type === "floor" ? ["gathered"] : []), "standing"],
    tracks: [["a", "act", () => help()[0]], ["b", "act", () => help()[1], [before]]],
    seen: [
      See.holds("a", "rightHand", "b", lifting), See.holds("b", "rightHand", "a", lifting),
      See.lifts(See.joint("b", "hips"), See.event("clasp"), See.event("standing"), SEATED_DROP),
      { type: "end", subject: "b", base: "standing" },
      ...See.crouches("a", Social.HELP_COUNTER.kneeDegrees, See.at("clasp")),
      See.leansTo("a", BACK, See.at(See.between("clasp", "standing", 0.5))),
    ],
  });
}

/** The part of the one who is kissed, on the clock of the one who kisses. */
function kissed(
  { blinkLeadSeconds }: Social.IKissStyle, hold: number = TIMING.hold,
): IAutoMovieMotionHumanPlay {
  return Social.receiveKiss({ ...TIMING, hold, blinkLeadSeconds, chinDegrees: Social.KISSED_CHIN_DEGREES });
}

function chair(): IAutoMovieMotionPerformance.IProp {
  return fixture("chair", AutoMovieArchetypeSeat.create({
    location: LOCATION, kind: "dining", mass: 5, seatDepth: 0.42,
  }, 1), at(0, 0, 0.85, 180));
}

const INFANT = { length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1 } as const;

function infant(): IAutoMovieMotionPerformance.IProp {
  return inHand("infant", AutoMovieArchetypeInfant.create({ location: LOCATION, ...INFANT }), "left", "seat");
}

/** Metres of a partition along its face. */
const PARTITION_LENGTH: number = 1.2;
/** Metres to the performer's left where the cover of a peek ends: a little past the shoulder. */
const COVER_EDGE: number = 0.25;

function partition(frame: ReturnType<typeof at>): IAutoMovieMotionPerformance.IProp {
  return fixture("wall", AutoMovieArchetypeWall.create({
    location: LOCATION, kind: "full", height: 2.4, length: PARTITION_LENGTH, thickness: 0.12, mass: 160,
  }), frame);
}

interface IStaging {
  performers?: readonly IMotionFeatureCase.IPerformer[];
  props?: () => IAutoMovieMotionPerformance.IProp[];
  /** What the film shows of the act beyond its order. */
  seen: readonly IMotionFeaturePromise[];
}

/** Two people, face to face when no marks are given, who each play a part. */
function pair(
  name: string,
  plays: () => readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay],
  order: readonly string[],
  { performers = FACING, props, seen }: IStaging,
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order, seen, ...(props === undefined ? {} : { props: props() }),
    tracks: [["a", "act", () => plays()[0]], ["b", "act", () => plays()[1]]],
  });
}

/** One person's act; everyone else on the marks stands through it. */
function one(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  order: readonly string[],
  { performers = ONE, props, seen }: IStaging,
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order, seen, ...(props === undefined ? {} : { props: props() }),
    tracks: [["a", "act", play], ...performers.slice(1).map(({ subject }) => bystander(subject))],
  });
}

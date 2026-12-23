import {
  AutoMovieMotionHumanGestureApplause as Applause,
  AutoMovieMotionHumanGestureEmblem as Emblem,
  AutoMovieMotionHumanGestureFeeling as Feeling,
  AutoMovieMotionHumanGestureGreeting as Greeting,
  AutoMovieMotionHumanGestureRestless as Restless,
  AutoMovieMotionHumanGestureTouch as Touch,
} from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { acting, seated, UP, work, world } = MotionFixture;

/** One staging of each gesture of the hands, the head and the trunk, over planted feet or on a chair. */
export function gestureFixtures(): readonly MotionFixture[] {
  return [...greetings(), ...emblems(), ...applause(), ...feelings(), ...touches(), ...restless()];
}

function greetings(): readonly MotionFixture[] {
  return [
    acting(act("wave", { ...Greeting.WAVES.friendly, sides: ["right"], approach: 0.5 })),
    work({ play: act("farewellTurnAndWave", {
      ...Greeting.FAREWELL, side: "right", approach: 0.5, partner: world(0, 1.6, 2), walk: { to: { x: 3, y: 0, z: -0.5 } },
    }) }),
    acting(act("bow", { ...Greeting.BOWS.polite, arms: "claspedFront" })),
    acting(act("curtsy", { ...Greeting.CURTSIES.light, backFoot: "right" })),
    acting(act("raiseHand", { approach: 0.5, hold: 0.8, retract: 0.5, side: "right", form: "classroom" })),
    acting(act("stopPalm", { ...Greeting.STOP_PALM, side: "left" })),
    acting(act("beckon", { ...Greeting.BECKONS.palmUpIndex, side: "right", approach: 0.4 })),
    acting(act("salute", { ...Greeting.SALUTE_STYLES.militaryUS, side: "right" })),
  ];
}

function emblems(): readonly MotionFixture[] {
  const { approve, disapprove, cheerful } = Emblem.SIGNS;
  const { rock, hangLoose, playfulClaws } = Emblem.PULSES;
  const approach = 0.4;
  return [
    acting(act("gestureThumbsUp", { ...approve, approach, sides: ["right"] })),
    acting(act("gestureThumbsDown", { ...disapprove, approach, sides: ["left"] })),
    acting(act("gestureOkSign", { ...approve, approach, sides: ["right"] })),
    acting(act("gestureVictorySign", { ...cheerful, approach, sides: ["right"], place: "chest", palmFacing: "out" })),
    acting(act("fingerGun", { ...Emblem.FINGER_GUN, approach, sides: ["right"], target: world(0, 1.4, 4), wink: "right" })),
    acting(act("rockHorns", { ...rock, approach, sides: ["right"] })),
    acting(act("shaka", { ...hangLoose, approach, sides: ["left"] })),
    acting(act("clawPose", { ...playfulClaws, approach, place: "cheek" })),
    acting(act("heartHands", { ...Emblem.HEART_STYLES.twoHandHeart, approach: 0.6 })),
    acting(act("crossFingers", { ...Emblem.CROSS_FINGERS.hopeful, sides: ["right"], approach })),
    acting(act("cutThroat", { ...Emblem.CUTS.threat, side: "right", approach })),
    acting(act("timeOut", { topHand: "left", approach, hold: 1, retract: 0.4 })),
    acting(act("moneyRub", { ...Emblem.MONEY_RUB, side: "right", approach })),
  ];
}

function applause(): readonly MotionFixture[] {
  return [
    acting(act("clap", { ...Applause.CLAPS.polite, striking: "right", approach: 0.4 })),
    acting(act("slowClap", { ...Applause.SLOW_CLAP, striking: "right", approach: 0.6 })),
    acting(act("cheer", { ...Applause.CHEERS.bouncing, approach: 0.4 })),
    acting(act("fistPump", { ...Applause.FIST_PUMP, side: "right", approach: 0.4 })),
    acting(act("rubHands", { ...Applause.RUBS.warmth, over: "right", approach: 0.4 })),
  ];
}

function feelings(): readonly MotionFixture[] {
  return [
    acting(act("shrug", { ...Feeling.SHRUGS.full, approach: 0.4, tilt: { side: "right", degrees: 8 } })),
    acting(act("palmsUp", { sides: ["left", "right"], approach: 0.4, hold: 0.6 })),
    acting(act("slump", Feeling.SLUMP)),
    work({ play: act("defeatedSlump", Feeling.DEFEATED_SLUMP) }),
    acting(act("squareShoulders", Feeling.SQUARE_SHOULDERS)),
    work({ play: act("dropToKnees", { ...Feeling.DROP_TO_KNEES, knee: "right" }) }),
    acting(act("prayer", { ...Feeling.PRAYERS.namaste, approach: 0.6 })),
    acting(act("pleadBeg", { ...Feeling.PLEAD_BEG, approach: 0.4 })),
    acting(act("facepalm", { ...Feeling.FACEPALMS.singleSlap, side: "right" })),
    acting(act("pinchBridge", { ...Feeling.PINCH_BRIDGE, side: "left", approach: 0.5 })),
    acting(act("headInHands", { ...Feeling.HEADS_IN_HANDS.standing, approach: 0.8 })),
    seated(act("headInHands", Feeling.HEADS_IN_HANDS.elbowsOnKnees)),
  ];
}

function touches(): readonly MotionFixture[] {
  return [
    acting(act("shush", { ...Touch.SHUSHES.gentle, side: "right", approach: 0.4 })),
    acting(act("earCup", { ...Touch.EAR_CUP, side: "right", approach: 0.5, source: world(0, 1.6, 2) })),
    acting(act("watchTap", { ...Touch.WATCH_TAP, wrist: "left", approach: 0.5 })),
    acting(act("chefsKiss", { ...Touch.CHEFS_KISS, side: "right", approach: 0.4 })),
    acting(act("chinStroke", { ...Touch.CHIN_STROKE, side: "left", approach: 0.5 })),
    acting(act("templeRub", { ...Touch.TEMPLE_RUB, sides: ["left", "right"], approach: 0.5 })),
    acting(act("neckRub", { ...Touch.NECK_RUBS.stress, side: "left", approach: 0.6 })),
  ];
}

function restless(): readonly MotionFixture[] {
  // The middle of the thigh.
  const from = { type: "site", site: "thighFrontRight" } as const;
  return [
    acting(act("snapFingers", { ...Restless.SNAPS.eureka, side: "right", approach: 0.35 })),
    seated(act("drumFingers", {
      ...Restless.DRUM_FINGERS, side: "right", approach: 0.5, retract: 0.5,
      surface: {
        type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
        x: { from }, y: { from }, z: { from },
        // The fingers point ahead and inward, so the forearm comes over the outside of the thigh.
        facing: { y: UP, z: { x: 0.7, y: 0, z: 0.7 } },
      },
    })),
    acting(act("tapFoot", { ...Restless.FOOT_TAPS.forefootTap, side: "right" })),
    seated(act("tapFoot", { ...Restless.FOOT_TAPS.seatedHeelBounce, side: "left" })),
    acting(act("impatientWait", { ...Restless.IMPATIENT_WAITS.crossed, side: "right" })),
    acting(act("casualStretch", Restless.STRETCHES.overheadInterlaced)),
    acting(act("crackKnuckles", Restless.CRACKS.interlacedPush)),
  ];
}

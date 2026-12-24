import {
  AutoMovieArchetypeFingerRing, AutoMovieArchetypeHairTie, AutoMovieArchetypeHandkerchief, AutoMovieArchetypeHat,
  AutoMovieArchetypeNecktie, AutoMovieArchetypeSpectacles, AutoMovieArchetypeWatch,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanHabit as Habit } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { AHEAD, TOP, UP, X, acting, at, bench, facing, inHand, loose, onFace, work, worn } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/habitFixtures.ts", line: 1, column: 1,
};

/** Hair, glasses, clothes and skin are touched where and in the order that each habit names. */
export function habitFixtures(): readonly MotionFixture[] {
  return [
    ...hair(), ...glasses(), ...hats(), ...ties(), ...fiddling(), ...clothes(), ...pockets(), ...wiping(), ...covering(), ...nails(),
  ];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;

function hair(): readonly MotionFixture[] {
  return [
    acting(act("tuckHairPractical", { hand: "right", approach: 0.4 })),
    acting(act("tuckHairShy", { hand: "left", approach: 0.4 })),
    acting(act("tuckHairFlirtatious", { hand: "both", approach: 0.4 })),
    acting(act("hairFlipConfident", { toward: "left" })),
    acting(act("hairFlipImpatient", { toward: "right" })),
    acting(act("brushHairCasual", { sides: ["right"], approach: 0.45 })),
    acting(act("brushHairStressed", { sides: ["left", "right"], approach: 0.45 })),
    acting(act("brushHairGrooming", { sides: ["left"], approach: 0.45 })),
    acting(act("tieHairLow", { hand: "right", wraps: 2 })),
    acting(act("tieHairHigh", { hand: "right", wraps: 2 })),
    work({
      props: [bench(), loose("tie", AutoMovieArchetypeHairTie.create({
        location: LOCATION, id: "tie", kind: "scrunchie", ...AutoMovieArchetypeHairTie.REFERENCE.scrunchie,
      }), at(-0.2, TOP, 0.45))],
      play: act("tieHairMid", { hand: "right", tie: "tie", wraps: 3 }),
    }),
  ];
}

/** The nose socket of glasses at the bridge, and some metres off it: down the nose is negative. */
const NOSE: IAutoMovieMotionFrameTarget = onFace("noseBridge", { x: 0, y: 0, z: -1 }, UP);
const onNose = (up: number, ahead: number): IAutoMovieMotionFrameTarget => ({ type: "offset", of: NOSE, transform: at(0, -ahead, up) });

function glasses(): readonly MotionFixture[] {
  const pair = () => AutoMovieArchetypeSpectacles.create({
    location: LOCATION, id: "glasses", ...AutoMovieArchetypeSpectacles.REFERENCE,
  }, 1);
  const onEars = () => [worn("glasses", pair(), "head", "noseBridge")];
  const shared = { glasses: "glasses", hand: "right" } as const;
  const pace = { reach: 0.5, withdraw: 0.45 };
  return [
    work({ props: onEars(), play: act("adjustGlasses", { type: "pushBridge", ...shared, seat: onNose(0.003, 0), move: 0.3, ...pace }) }),
    work({
      props: onEars(),
      play: act("adjustGlasses", {
        type: "peerOver", ...shared, seat: onNose(-0.018, 0.01), move: 0.35, ...pace, body: Habit.OVER_GLASSES.peer,
        after: { hold: 0.8, ease: 0.4 },
      }),
    }),
    work({ props: onEars(), play: act("adjustGlasses", { type: "straightenTemples", ...shared, seat: onNose(0.004, 0), move: 0.3, ...pace }) }),
    work({
      props: onEars(),
      play: act("adjustGlasses", {
        type: "removeAndFold", ...shared, foldDegrees: 90, cleared: facing(0, 1.58, 0.32, AHEAD, DOWN), lowered: facing(0, 1.25, 0.34, AHEAD, DOWN),
        pace: { reach: 0.5, clear: 0.4, lower: 0.6, grasp: 0.35, fold: 0.35, withdraw: 0.5 },
      }),
    }),
    work({
      props: [inHand("glasses", pair(), "right", "hold")],
      play: act("adjustGlasses", {
        type: "chewTempleTip", ...shared, tip: "templeTipRight", move: 0.8, hold: 1.2, withdraw: 0.6, body: Habit.OVER_GLASSES.ponder,
      }),
    }),
    acting(act("adjustGlasses", { type: "mimed", hand: "left", approach: 0.4, hold: 0.3 })),
  ];
}

/** A hat on the crown, tilted by degrees from there, forward when positive. */
function hats(): readonly MotionFixture[] {
  const hat = () => worn("hat", AutoMovieArchetypeHat.create({
    location: LOCATION, id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14,
  }, 1), "head", "crown");
  const onCrown = (degrees: number): IAutoMovieMotionFrameTarget =>
    ({ type: "offset", of: onFace("crown", UP, AHEAD), transform: at(0, 0, 0, degrees, X) });
  const times = { hat: "hat", hand: "right", reach: 0.6, move: 0.35, withdraw: 0.6 } as const;
  return ([["pullBrimDown", 12], ["tiltBack", -15], ["seatSnug", 3]] as const).map(([type, degrees]) => work({
      props: [hat()], play: act("adjustHat", { type, ...times, seat: onCrown(degrees) }),
  }));
}

function ties(): readonly MotionFixture[] {
  return ([["tightenTie", 0.04], ["loosenTie", 0], ["straightenTie", 0]] as const).map(([name, from]) => work({
      props: [{
      ...worn("tie", AutoMovieArchetypeNecktie.create({
        location: LOCATION, id: "tie", kind: "necktie", ...AutoMovieArchetypeNecktie.REFERENCE.necktie,
      }, 1), "neck", "nape"),
      travels: { knotDrop: from },
    }],
      play: act(name, { tie: "tie", hand: "right", reach: 0.6, withdraw: 0.6 }),
  }));
}

function fiddling(): readonly MotionFixture[] {
  const watch = () => worn("watch", AutoMovieArchetypeWatch.create({
    location: LOCATION, id: "watch", wristDiameter: 0.062, thickness: 0.002, strapWidth: 0.018, crownDiameter: 0.007, crownSide: "right",
  }, 1), "leftLowerArm", "wristLeft");
  const shared = { wears: "left", shown: Habit.AT_WAIST } as const;
  const pace = { reach: 0.6, turn: 0.35, settle: 0.2, withdraw: 0.5 };
  return [
    work({
      props: [{
        ...loose("ring", AutoMovieArchetypeFingerRing.create({ location: LOCATION, id: "ring", circumference: 0.058, wire: 0.002, mass: 0.004 }), at(0, 0, 0)),
        // The hole runs along the finger, near the middle of its first bone.
        worn: { subject: "a", bone: "leftRingProximal", offset: at(0.018, 0, 0, 90) },
        travels: { spin: 0 },
      }],
      play: act("twistRing", { ring: "ring", ...shared, turns: 3, degrees: 60, pace }),
    }),
    work({
      props: [watch()],
      play: act("adjustWatch", {
        type: "nudgeCase", watch: "watch", ...shared, pace: { reach: 0.6, move: 0.3, withdraw: 0.5 },
        // The underside of the case on the wrist, moved along the arm and turned about its normal.
        seat: { type: "offset", of: { type: "site", site: "wristLeft" }, transform: at(0, 0, 0.012, 180, X) },
      }),
    }),
    work({
      props: [{ ...watch(), travels: { crown: 0 } }],
      play: act("adjustWatch", { type: "windCrown", watch: "watch", ...shared, turns: 4, degrees: 40, pace }),
    }),
  ];
}

function clothes(): readonly MotionFixture[] {
  return [
    acting(act("tugCollarHot", { side: "right", approach: 0.4 })),
    acting(act("adjustLapelsReady", { approach: 0.45 })),
    acting(act("wrapScarf", { side: "right", approach: 0.4 })),
    acting(act("loosenScarf", { approach: 0.45 })),
    acting(act("fidgetNecklaceThoughtful", { side: "right", approach: 0.4 })),
    work({ play: act("rollUpSleevesForWork", { sides: ["left", "right"], approach: 0.5 }) }),
    work({ play: act("huddleInCoat", { approach: 0.45, stays: true }) }),
    acting(act("popCollar", { approach: 0.45 })),
    ...(["dustShoulder", "dustShoulderSmug", "dustFrontAndThighs", "dustSeat", "dustAll"] as const).map((name) =>
      acting(act(name, { side: "right", approach: 0.45 }))),
  ];
}

function pockets(): readonly MotionFixture[] {
  const times = { approach: 0.4, move: 0.3, hold: 0.8, retract: 0.4 };
  return [
    ...(["trouserPockets", "backPockets", "coatPockets", "hoodiePocket"] as const).map((name) =>
      acting(act(name, { ...times, sides: ["left", "right"] }))),
    work({
      before: [act("trouserPockets", { ...times, sides: ["right"], stays: true })],
      play: act("handsOutOfPockets", { sides: ["right"], pocket: Habit.POCKETS.trouserFront, move: 0.3, retract: 0.4 }),
    }),
  ];
}

function wiping(): readonly MotionFixture[] {
  const cloth = () => inHand("cloth", AutoMovieArchetypeHandkerchief.create({
    location: LOCATION, id: "cloth", ...AutoMovieArchetypeHandkerchief.REFERENCE,
  }, 1), "right", "grip");
  return [
    acting(act("wipeSweatHot", { hand: "right", approach: 0.4 })),
    acting(act("wipeTearsCrying", { hand: "left", eyes: ["left", "right"], approach: 0.45 })),
    acting(act("wipeMouthRough", { hand: "right", approach: 0.35 })),
    work({
      props: [cloth()],
      play: act("wipeMouthPolite", { hand: "right", approach: 0.5, cloth: { prop: "cloth", site: "centerDab" } }),
    }),
  ];
}

/** The hands over the eyes, the ears, the nose and the mouth. */
function covering(): readonly MotionFixture[] {
  return [
    acting(act("horizonVisor", { side: "right", approach: 0.45 })),
    acting(act("brightBlinded", { side: "right", approach: 0.3 })),
    acting(act("coverEarsNoise", {})),
    acting(act("pinchNoseStench", { side: "right", approach: 0.4 })),
    ...(["coverMouthShock", "gaspHorror", "gaspGiggle", "gaspDisgust"] as const).map((name) => acting(act(name, { side: "right" }))),
  ];
}

function nails(): readonly MotionFixture[] {
  return (["nailsBored", "nailsBuff"] as const).map((name) => acting(act(name, { side: "right", approach: 0.5 })));
}

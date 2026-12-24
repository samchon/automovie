import {
  AutoMovieArchetypeCyclingHelmet, AutoMovieArchetypeFaceMask, AutoMovieArchetypeFingerRing, AutoMovieArchetypeHandcuffs, AutoMovieArchetypeHat, AutoMovieArchetypeNecklace, AutoMovieArchetypeSpectacles,
} from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { workBench } from "./workBench";
import { wornOn } from "./wornOn";

/**
 * A hat, glasses, a helmet and a mask that somebody puts on, and a hat, a medal, a ring and cuffs
 * that are put on somebody else.
 *
 * All metres, degrees and seconds are chosen.
 */
export function dressCases(): readonly IStagedCase[] {
  return [hat(), tipsHat(), glasses(), presents(), helmet(), mask(), partnerHat(), medal(), ring(), cuffs()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** The brim between the thumb below it and the fingers, on the right of the hat. */
function brimmed(): IAutoMovieMotionJoin {
  return gripOf({ on: onPart("hat", "grip"), out: AXES.back, fingers: AXES.down });
}

function felt() {
  return AutoMovieArchetypeHat.create({ location: here(), id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 }, 1);
}

/** An end of the left hand that touches a site of the head. */
function touches(end: string, on: string): IAutoMovieMotionJoin {
  return { a: facing(onPart("a", on)), b: onPart("a", end), hold: propAct.nearly(50) };
}

/** From a block on the bench over the head and down on it, while the left palm steadies the temple. */
function hat(): IStagedCase {
  const [x, z, rise] = [-0.2, 0.42, 0.12];
  return companyCase("dress-hat", {
    seconds: 4.4, things: () => [inHand.lying(felt(), { at: workBench.place(x, z, rise) })],
    boxes: [workBench(), placeBox({ id: "block", half: { x: 0.06, y: rise / 2, z: 0.06 }, mass: null, at: workBench.place(x, z, rise / 2) })],
    does: () => [
      propAct.takes({
        id: "takes", from: BEGIN, thing: "hat", grip: brimmed(), lies: shifted(onPart("block", "top")), arrives: 0.7, holds: at("puts/leaves"),
        carry: propAct.comes(onPart("hat", "wear"), facing(shifted(wornOn.crown(), { y: 0.12 })), 0.9, propAct.nearly(20)),
      }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "hat", on: wornOn.crown(), base: "wear", arrives: 0.6, clear: 0.06, releases: 0.4, returns: { arrives: 0.6 } }),
      ...propAct.steadies("steadies", "left", at("takes/lifts"), touches("leftPalm", "leftTemple"), 0.9, "puts/leaves"),
      seen.past(onPart("hat", "crownTop"), "crown", seen.UP, ["puts/leaves", "puts/end"], { least: 0 }),
    ],
  });
}

/** The worn hat goes up by its brim and back to where it sat. */
function tipsHat(): IStagedCase {
  return companyCase("dress-tip-hat", {
    seconds: 3.2, things: () => [inHand.loose(felt())],
    does: () => [
      wornOn.wears("hat", wornOn.crown(), at("takes/lifts")),
      propAct.takes({
        id: "takes", from: BEGIN, thing: "hat", grip: brimmed(), lies: null, arrives: 0.6, holds: at("puts/leaves"), stays: 0.2,
        carry: propAct.comes(onPart("hat", "wear"), facing(shifted(wornOn.crown({ tips: 10 }), { y: 0.08 })), 0.35, propAct.SQUARE),
      }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "hat", on: wornOn.crown(), base: "wear", arrives: 0.4, clear: 0.05, returns: { arrives: 0.6 } }),
      seen.moved(onPart("hat", "wear"), "takes/lifts", "takes/end", { least: 0.05 }, seen.UP),
    ],
  });
}

/** By the right temple from the bench to the nose, while the left index lies at the ear. */
function glasses(): IStagedCase {
  const thing = () => inHand.lying(AutoMovieArchetypeSpectacles.create({ location: here(), id: "glasses", ...AutoMovieArchetypeSpectacles.REFERENCE }, 1), { at: workBench.place(-0.2, 0.42) });
  return companyCase("dress-glasses", {
    seconds: 4.2, things: () => [thing()], boxes: [workBench()],
    does: () => [
      propAct.takes({
        id: "takes", from: BEGIN, thing: "glasses", grip: gripOf({ on: onPart("glasses", "rightTempleGrip"), fingers: AXES.ahead }), lies: workBench.spot(-0.2, 0.42), arrives: 0.7, holds: at("puts/leaves"),
        carry: propAct.comes(onPart("glasses", "wear"), facing(wornOn.nose({ ahead: 0.16 })), 0.9, propAct.nearly(20)),
      }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "glasses", on: wornOn.nose(), base: "wear", arrives: 0.6, clear: 0.12, releases: 0.3, returns: { arrives: 0.6 } }),
      propAct.shapes("points", at("takes/lifts"), "left", FINGERS.one, 0.8, at("puts/leaves")), ...propAct.steadies("steadies", "left", at("takes/lifts"), touches("leftIndexTip", "leftEar"), 1.2, "puts/leaves"),
    ],
  });
}

/** The left hand is held out with its back up for two seconds, as for somebody who takes it. */
function presents(): IStagedCase {
  const held = handAt("left", { out: limbs.arm(0.03), up: limbs.arm(-0.31), ahead: limbs.arm(0.73), fingers: AXES.ahead, palm: AXES.down });
  return companyCase("dress-present-hand", {
    seconds: 3.8,
    does: () => [
      propAct.brings("presents", BEGIN, [propAct.comes(onPart("a", "leftPalm"), held, 0.45, propAct.within(10))], 2), propAct.shapes("eases", BEGIN, "left", FINGERS.eased, 0.45, at("presents/end")), propAct.home(at("presents/end"), "left", 0.45),
      seen.moved("leftPalm", "presents/brought", "presents/end", { most: limbs.arm(0.034) }), seen.past("leftPalm", "sternum", seen.AHEAD, "presents/brought", { least: limbs.arm(0.35) }),
    ],
  });
}

/** Both palms lie on the sides of the shell, lift it over the crown, lower it and press it down for half a second. */
function helmet(): IStagedCase {
  const thing = () => inHand.lying(AutoMovieArchetypeCyclingHelmet.create({ location: here(), id: "helmet", width: 0.21, height: 0.16, depth: 0.29, mass: 0.3, thickness: 0.025, holdShare: 0.4 }), { at: workBench.place(0, 0.42) });
  // The length of both places runs up the wall to the dome.
  const palmed = (side: AutoMovieHumanSide): IAutoMovieMotionJoin => gripOf({ side, on: onPart("helmet", side === "right" ? "grip" : "supportGrip"), fingers: AXES.left, before: { y: 0 }, hold: propAct.within(15) });
  return companyCase("helmet-put-on", {
    seconds: 4.6, things: () => [thing()], boxes: [workBench()],
    does: () => [
      propAct.takes({
        id: "takes", from: BEGIN, thing: "helmet", grip: palmed("right"), lies: workBench.spot(0, 0.42), arrives: 0.7, closes: { digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("puts/leaves"),
        carry: propAct.comes(onPart("helmet", "wear"), facing(shifted(onPart("a", "crown"), limbs.arms({ y: 0.24 }))), 1, propAct.nearly(15)),
      }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "helmet", on: onPart("a", "crown"), base: "wear", arrives: 0.8, clear: 0.1, releases: 0.5, returns: { arrives: 0.8 } }),
      propAct.shapes("cups", BEGIN, "left", FINGERS.cupped, 0.7, at("puts/leaves")), ...propAct.steadies("holds too", "left", BEGIN, propAct.worked(palmed("left")), 0.7, "puts/leaves"),
    ],
  });
}

/** Held by its wire it comes over the mouth, while the left index lies at the ear. */
function mask(): IStagedCase {
  const thing = () => inHand.loose(AutoMovieArchetypeFaceMask.create({ location: here(), id: "mask", kind: "pleatedSurgical", ...AutoMovieArchetypeFaceMask.REFERENCE.pleatedSurgical }));
  const mouth = onPart("a", "mouth");
  return companyCase("dressing-face-mask", {
    seconds: 3, things: () => [thing()],
    does: () => [
      inHand.pinched("mask", { site: "noseBridge", fingers: AXES.left }, at("puts/leaves")), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, at("puts/leaves")),
      propAct.puts({
        id: "puts", from: BEGIN, thing: "mask", on: mouth, base: "wear", arrives: 0.35, clear: 0.05, releases: 0.3, returns: { arrives: 0.5 },
        through: [propAct.comes(onPart("mask", "wear"), facing(shifted(mouth, { y: 0.09 })), 0.6, propAct.within(20))],
      }),
      propAct.shapes("points", BEGIN, "left", FINGERS.one, 0.6, at("puts/leaves")), ...propAct.steadies("steadies", "left", BEGIN, touches("leftIndexTip", "leftEar"), 0.9, "puts/leaves"),
    ],
  });
}

/** Somebody who stands with their back to the person. */
const TURNED: companyCase.IPerson = { id: "b", at: { x: 0, y: 0, z: 0.45 } };

function partnerHat(): IStagedCase {
  const crown = wornOn.crown({ person: "b" });
  return companyCase("dressing-partner-hat", {
    seconds: 3.2, persons: [{ id: "a" }, TURNED], things: () => [inHand.loose(felt())],
    does: () => [
      inHand.pinched("hat", { site: "grip", out: AXES.back, fingers: AXES.down }, at("puts/leaves")), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, at("puts/leaves")),
      propAct.puts({
        id: "puts", from: BEGIN, thing: "hat", on: crown, base: "wear", arrives: 0.5, clear: 0.06, releases: 0.4, returns: { arrives: 0.6 },
        through: [propAct.comes(onPart("hat", "wear"), facing(shifted(crown, { y: 0.12 })), 0.8, propAct.nearly(20))],
      }),
      seen.past(onPart("hat", "crownTop"), onPart("b", "crown"), seen.UP, ["puts/leaves", "puts/end"], { least: 0 }),
    ],
  });
}

/** Both hands lead the ribbon over the head of somebody who bows, and lay it round the neck. */
function medal(): IStagedCase {
  const [length, breadth, middle] = [0.9, 0.21, 0.177];
  const thing = () => inHand.loose(AutoMovieArchetypeNecklace.create({ location: here(), kind: "ribbon", id: "medal", length, breadth }, 1));
  // The disc looks away from who wears it, so the left side of the loop is in the right hand.
  const pinched = (side: AutoMovieHumanSide): gripOf.IHand =>
    ({ side, on: onPart("medal"), at: { x: side === "right" ? breadth / 2 : -breadth / 2, y: 0, z: middle }, out: side === "right" ? AXES.left : AXES.right, fingers: AXES.back });
  const { on: _, ...right } = pinched("right");
  const bows = (of: string, value: number): IAutoMovieMotionBend => ({ coordinate: { body: "b", of, axis: "flexion" }, value });
  const neck: IAutoMovieFrameOffset = shifted(onPart("b", "neck"), limbs.arms({ y: 0.03, z: -0.12 }), turnedBy("x", 60));
  return companyCase("medal-over-head", {
    seconds: 4, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.55 }, facing: 180 }], things: () => [thing()],
    does: () => [
      AutoMovieMotionPosture.show({ id: "bows", location: here(), from: STAGE_START, bends: [bows("neck", 20), bows("head", 15)], arrives: 0.5, lasts: at("puts/leaves") }),
      inHand.pinched("medal", right, at("puts/leaves")), ...propAct.steadies("holds too", "left", STAGE_START, propAct.worked(gripOf(pinched("left"))), 0, "puts/leaves"),
      ...SIDES.map((side) => propAct.shapes(`${side} pinches`, STAGE_START, side, FINGERS.pinched, 0.2, at("puts/leaves"))),
      propAct.puts({
        id: "puts", from: BEGIN, thing: "medal", on: neck, arrives: 0.8, clear: 0, releases: 0.5, returns: { arrives: 0.8 },
        through: [propAct.comes(onPart("medal"), shifted(onPart("b", "head"), { y: 0.3, z: -middle }), 1, propAct.within(25))],
      }),
      seen.past(onPart("medal", "face"), onPart("b", "neck"), { x: 0, y: -1, z: 0 }, ["puts/leaves", "puts/end"], { least: 0.15 }),
    ],
  });
}

/** Over the finger of a hand that lies on the left palm, straight along it to its first bone. */
function ring(): IStagedCase {
  const finger: IAutoMovieFrameReference = shifted({ type: "aimed", from: onPart("b", "leftRingProximal"), axis: AXES.up, toward: onPart("b", "leftRingIntermediate") }, { y: 0.018 });
  const palm = onPart("b", "leftPalm");
  return companyCase("dress-slip-ring", {
    seconds: 4.2, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.6 }, facing: 180 }],
    things: () => [inHand.loose(AutoMovieArchetypeFingerRing.create({ location: here(), id: "ring", circumference: 0.058, wire: 0.002, mass: 0.004 }))],
    does: () => [
      propAct.keeps("presents", BEGIN, propAct.comes(palm, outAt({ x: 0, y: 1.05, z: 0.3 }, AXES.down, AXES.back), 0.45, propAct.within(10))),
      // The length of the place on the band runs along the finger, away from the person.
      inHand.pinched("ring", { site: "grip", fingers: AXES.left }, at("puts/leaves")), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, at("puts/leaves")),
      ...propAct.steadies("supports", "left", at("presents/arrival"), { a: facing(palm), b: onPart("a", "leftPalm"), hold: propAct.nearly(30) }, 0.45, "puts/end"),
      propAct.puts({ id: "puts", from: at("supports/contact"), thing: "ring", on: finger, base: "wear", hold: propAct.nearly(10), arrives: 1.2, clear: 0.075, releases: 0.35, returns: { arrives: 0.45 } }),
      seen.apart(onPart("ring", "wear"), onPart("b", "leftRingProximal"), ["puts/contact", "puts/end"], { most: 0.03 }),
    ],
  });
}

/**
 * The wrists lie behind the back. One cuff goes round the right one, and the left one comes into the other cuff.
 *
 * The single strand of a cuff swings round by itself as it strikes the wrist.
 */
function cuffs(): IStagedCase {
  const thing = () => inHand.loose(AutoMovieArchetypeHandcuffs.create({
    location: here(), id: "cuffs", model: "700C", perimeter: 0.18, chain: 0.048, strand: 0.0035, boxHeight: 0.012, boxWidth: 0.028, boxLength: 0.015, link: 0.003,
  }), [{ of: "swing", value: 110 }, { of: "linkedSwing", value: 110 }]);
  // The arm goes through the ring along the last axis of the place in it.
  const wrist = (side: AutoMovieHumanSide): IAutoMovieFrameOffset => shifted(onPart("b", `${side}Wrist`), undefined, turnedBy("y", 90));
  const behind = (side: AutoMovieHumanSide) => propAct.comes(onPart("b", `${side}HandBack`), facing(shifted(onPart("b", "lowerBack"), limbs.arms({ x: side === "left" ? 0.09 : -0.09 }))), 1.2, propAct.nearly(60));
  const shuts = (of: string, from: string) => AutoMovieMotionPosture.play({ id: `${of} shuts`, location: here(), from: at(from), body: "cuffs", pace: { type: "keyed" }, keys: [{ when: 0, values: [{ of, value: 110 }] }, { when: 0.25, values: [{ of, value: 0 }] }] });
  return companyCase("dressing-bind-wrists", {
    seconds: 6, persons: [{ id: "a" }, TURNED], things: () => [thing()],
    does: () => [
      propAct.keeps("right wrist waits", BEGIN, behind("right")), propAct.brings("left wrist waits", BEGIN, [behind("left")], at("second wrist/begin")),
      inHand.pinched("cuffs", { site: "grip" }, at("puts/leaves")), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, at("puts/leaves")),
      propAct.puts({ id: "puts", from: at("right wrist waits/arrival"), thing: "cuffs", on: wrist("right"), base: "wear", hold: propAct.within(20), arrives: 1.1, clear: 0.06, releases: 1.3, returns: { arrives: 0.6 } }),
      shuts("swing", "puts/contact"), ...propAct.steadies("second wrist", "left", at("puts/contact", 0.3), { a: onPart("cuffs", "linkedWear"), b: facing(wrist("left")), hold: propAct.within(30) }, 0.6, null), shuts("linkedSwing", "second wrist/contact"),
      seen.apart(onPart("b", "rightWrist"), onPart("b", "leftWrist"), ["second wrist/contact", "puts/end"], { most: limbs.arm(0.35) }),
    ],
  });
}

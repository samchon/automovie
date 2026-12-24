import type { AutoMovieHumanSide, IAutoMovieStagingCondition } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionSign } from "../../../templates/expression/expressive/AutoMovieMotionSign";
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import type { IStagedCase } from "./IStagedCase";
import { fingerBends } from "./fingerBends";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { signCase } from "./signCase";
import { standingCase } from "./standingCase";
import { touchCase } from "./touchCase";

/**
 * Signs of the hand that stand for a word, letters spelled with the fingers, and a wall that is
 * not there.
 *
 * All places, degrees and seconds are chosen.
 */
export function emblemCases(): readonly IStagedCase[] {
  return [...signs(), ...pulses(), ...joined(), ...pads(), ...cuts(), fingerGun(1), fingerGun(2), binoculars(), spelling(), ...walls()];
}

function signs(): readonly IStagedCase[] {
  return [
    signCase("gesture-thumbs-up", "thumbUp", { also: [over("right", 1)] }), signCase("gesture-thumbs-up-both", "thumbUp", { both: true, also: [over("left", 1), over("right", 1)] }),
    signCase("gesture-thumbs-down", "thumbDown", { side: "left", also: [over("left", -1)] }),
    // Over the head, for somebody across the street.
    signCase("gesture-thumbs-up-overhead", "thumbUpHigh", { side: "left", also: [over("left", 1)] }), signCase("gesture-ok-sign", "ok"),
    signCase("gesture-victory-chest-out", "victory", { also: [spread("right")] }), signCase("gesture-victory-cheek-in", "victoryAtCheek", { side: "left", also: [spread("left")] }), signCase("gesture-shrug", "shrug"),
    ...(["one", "two", "three", "four", "five"] as const).map((number) => signCase(`gesture-count-${number}`, number)),
  ];
}

/** Signs that move while they stand, from one place to another and back. */
function pulses(): readonly IStagedCase[] {
  return [
    signCase("gesture-rock-horns", "horns"), signCase("gesture-rock-horns-overhead", "hornsHigh", { side: "left" }), signCase("gesture-shaka", "shaka", { side: "left" }),
    signCase("gesture-claws-cheek", "clawsAtCheeks"), signCase("gesture-claws-chest", "claws"),
  ];
}

/** Signs that two hands make together: one is formed and the other one comes to it. */
function joined(): readonly IStagedCase[] {
  // The heart is open between the palms.
  const open = promised("it is open", here(), at("gesture/shown"), { type: "distance", from: onPart("a", "leftPalm"), to: onPart("a", "rightPalm") }, { least: limbs.arm(0.087) });
  return [signCase("gesture-heart-twoHandHeart", "heart", { also: [open] }), signCase("gesture-heart-overheadHeart", "heartHigh", { also: [open] }), signCase("gesture-time-out", "timeOut")];
}

/** Signs in which a digit lies on another one of its hand: a small heart, crossed fingers, and money. */
function pads(): readonly IStagedCase[] {
  const { Thumb, Ring, Little } = FINGERS.one;
  // The pad of the middle finger lies on the back of the index, so both look the same way.
  const behind = (side: AutoMovieHumanSide) => shifted(onPart("a", `${side}IndexPad`), { y: limbs.arm(-0.024) });
  const hidden = (name: string, side: AutoMovieHumanSide, on: string): IStagedCase => touchCase(`gesture-cross-fingers-${name}`, {
    touches: [{ arrives: 0.6, lasts: 1.5, ends: [[`${side}HandBack`, on, 45], [`${side}MiddlePad`, facing(behind(side)), 40]], fingers: { [side]: { Thumb, Index: [0, 0, 0, -6], Ring, Little } } }], wears: SMILE,
  });
  return [
    signCase("gesture-heart-fingerHeart", "heartOfFingers"), signCase("gesture-cross-fingers-hopeful", "crossFingers"),
    // Out of sight, on the loins or higher up at the side.
    hidden("behindBack", "left", "lowerBack"), hidden("kidney", "right", "rightKidney"),
    signCase("gesture-money-rub", "money"),
  ];
}

/** A tip is drawn past the throat from the other side to the own one, and does not touch it. */
function cuts(): readonly IStagedCase[] {
  return [signCase("gesture-cut-throat-threat", "cutThroat"), signCase("gesture-cut-throat-offAir", "cutTake", { side: "left" })];
}

/** Both hands are rolled to tubes before the eyes, the thumbs at the face, and look for something from the left to the right. */
function binoculars(): IStagedCase {
  const tube: handCase.IHand = { fingers: FINGERS.cupped, at: { from: "head", ...limbs.reach(0.095, 0.103, 0.224), fingers: { x: -0.3, y: 1, z: 0 }, palm: { x: -1, y: -0.3, z: 0 } } };
  const level: playRows.IShown = { "neck.twist": 0, "head.twist": 0 };
  return handCase("gesture-binoculars", {
    strokes: [{ arrives: 0.7, lasts: 2.4, hands: { left: tube, right: tube } }],
    also: [
      playRows("searches", 1, [[0, level], [0.6, { "neck.twist": 12, "head.twist": 12 }], [1.1, { "neck.twist": -12, "head.twist": -12 }], [0.6, level]]),
      ...SIDES.map((side) => promised(`the ${side} hand is before the eye`, here(), at("gesture/stroke0"), { type: "distance", from: onPart("a", "crown"), to: onPart("a", `${side}Palm`), along: { x: 0, y: 0, z: 1 } }, { least: limbs.arm(0.138) })),
    ],
  });
}

/**
 * The barrel is on the target, the thumb falls, and the hand kicks up by 13 degrees and comes back
 * onto the target.
 */
function fingerGun(shots: 1 | 2): IStagedCase {
  const [name, side, barrel] = shots === 1 ? ["gesture-finger-gun", "right", FINGERS.gun] as const : ["gesture-finger-gun-double", "left", { ...FINGERS.gun, Middle: [0, 0, 0] }] as const;
  const target = worldAt({ x: 60, y: 1.4, z: 80 });
  const [raises, drops, kicks, rests] = [0.4, 0.08, 0.24, 0.5];
  const cycle: number = drops + kicks;
  const last: number = raises + shots * cycle;
  const fallen = { ...barrel, Thumb: [5, 30, 20] } as const;
  const palm = onPart("a", `${side}Palm`);
  const fires = Array.from({ length: shots }, (_, shot) => raises + shot * cycle);
  return standingCase(name, 0.3 + last + rests + 0.5 + 0.3, () => {
    const aims = (id: string, from: number, arrives: number, lasts: number) => AutoMovieMotionReach.look({
      id, location: here(), from: at(STAGE_START.id, 0.3 + from), frame: onPart("a", `${side}IndexTip`), axis: UP, toward: target, within: 3, arrives, lasts,
    });
    const digits = (fingers: fingerBends.IFingers, arrives: number, lasts: number): AutoMovieMotionGesture.IStroke => ({
      arrives, lasts, places: [], shakes: [],
      shape: [...fingerBends(side, fingers), { coordinate: { body: "a", of: `${side}LowerArm`, axis: "flexion" }, value: 60, spread: 15 }],
    });
    return [
      AutoMovieMotionGesture.gesture({
        id: "gesture", location: here(), from: at(STAGE_START.id, 0.3), stance: UNSTATED,
        // The back of the hand is up, so the kick lifts the barrel.
        aims: [{ frame: palm, axis: UP, toward: worldAt({ x: 0, y: -1000, z: 0 }), within: 30, arrives: raises }],
        strokes: [digits(barrel, raises, 0), ...fires.flatMap((_, shot) => [digits(fallen, drops, 0), digits(barrel, kicks, shot === shots - 1 ? rests : 0)])],
        returns: [{ end: palm, target: held(palm, STAGE_START), arrives: 0.5, stance: UNSTATED }],
      }),
      // It is on the target until each shot, and after the last kick.
      aims("aims0", 0, raises, drops), ...(shots === 1 ? [] : [aims("aims1", raises + drops, kicks, drops)]), aims("rested", last - kicks, kicks, rests),
      ...fires.map((fire, shot) => AutoMovieMotionPosture.layOver({
        id: `kick${shot}`, location: here(), from: at(STAGE_START.id, 0.3 + fire + drops), lasts: kicks, ramp: 0,
        on: [{ type: "coordinate", coordinate: { body: "a", of: `${side}Hand`, axis: "flexion" }, factor: 1 }],
        law: { type: "wave", period: 2 * kicks, sines: [{ amplitude: -13, phase: 0 }] },
      })),
      ...(shots === 2 ? [] : [playRows("wink", 0.3 + raises, [
        [0, { eyeBlinkRight: 0, cheekSquintRight: 0 }], [drops, { eyeBlinkRight: 1, cheekSquintRight: 0.4 }], [kicks, { eyeBlinkRight: 0, cheekSquintRight: 0 }],
      ])]),
    ];
  });
}

/** The fingers take one shape after another while the hand stays where it is. */
function spelling(): IStagedCase {
  const letter = (index: number, middle: number, arrives: number): AutoMovieMotionSign.IPhrase.ISaid => ({
    sign: {
      near: { lead: { at: { out: 0.26, up: 0.17, ahead: 0.41, fingers: UP, palm: AHEAD }, fingers: { Index: [index, index, index / 2], Middle: [middle, middle, middle / 2] } } }, times: { arrives, lasts: 0.15, back: 0.6 },
    },
  });
  return standingCase("expressive-fingerspell", 2.65, () => [
    AutoMovieMotionSign.phrase({ id: "gesture", location: here(), from: at(STAGE_START.id, 0.3), body: "a", side: "right", stood: STAGE_START, signs: [letter(0, 80, 0.6), letter(0, 0, 0.2), letter(80, 0, 0.2)] }),
  ]);
}

/** A palm comes to a wall that is not there, stays on it and goes away. */
function walls(): readonly IStagedCase[] {
  return SIDES.map((side) => handCase(`expressive-mime-wall-${side}`, {
    back: 0.8, strokes: [{ arrives: 0.8, lasts: 1, hands: { [side]: { fingers: FINGERS.flat, at: { from: "world", out: limbs.leg(0.194), up: limbs.leg(1.527), ahead: limbs.leg(0.366), fingers: UP, palm: AHEAD } } } }],
  }));
}

/** The thumb points up, or down for -1, by at least half of its length. */
function over(side: AutoMovieHumanSide, way: 1 | -1): IAutoMovieStagingCondition {
  return promised(`the ${side} thumb points ${way === 1 ? "up" : "down"}`, here(), at("gesture/shown"), {
    type: "angle", a: { type: "world" }, axisA: { x: 0, y: way, z: 0 }, b: onPart("a", `${side}ThumbTip`), axisB: UP,
  }, { most: 60 });
}

/** The two fingers make a V. */
function spread(side: AutoMovieHumanSide): IAutoMovieStagingCondition {
  return promised("the fingers are spread", here(), at("gesture/shown"), { type: "distance", from: onPart("a", `${side}IndexTip`), to: onPart("a", `${side}MiddleTip`) }, { least: limbs.arm(0.052) });
}

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

const { smile: SMILE } = FACES;

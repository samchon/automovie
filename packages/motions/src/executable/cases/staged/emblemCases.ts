import type { AutoMovieHumanSide, IAutoMovieStagingCondition, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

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
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { fingerBends } from "./fingerBends";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { onSides } from "./onSides";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { swung } from "./swung";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";

/**
 * Signs of the hand that stand for a word, letters spelled with the fingers, and a wall that is
 * not there.
 *
 * All places, degrees and seconds are chosen.
 */
export function emblemCases(): readonly IStagedCase[] {
  return [...signs(), ...pulses(), ...joined(), ...pads(), ...cuts(), fingerGun(1), fingerGun(2), spelling(), ...walls()];
}

function signs(): readonly IStagedCase[] {
  const sign = (name: string, side: AutoMovieHumanSide, hand: handCase.IHand, wears: playRows.IShown, also: readonly IAutoMovieStagingStatement[] = []): IStagedCase =>
    handCase(`gesture-${name}`, { strokes: [{ arrives: 0.4, lasts: 0.8, hands: { [side]: hand } }], wears, also });
  const thumb: handCase.IHand = { fingers: FINGERS.thumbUp, at: { out: 0.14, up: 0.01, ahead: 0.27, fingers: { x: -0.5, y: 0, z: 1 }, palm: { x: -1, y: 0, z: -0.5 } } };
  const nods: playRows.IShown = { ...SMILE, "head.flexion": 6 };
  const tilts: playRows.IShown = { ...GRIN, "head.abduction": 6 };
  const victory = (at_: Pick<handAt.IPlace, "from" | "out" | "up" | "ahead" | "fingers">, palm: IAutoMovieVector3): handCase.IHand => ({ fingers: FINGERS.victory, at: { ...at_, palm } });
  return [
    sign("thumbs-up", "right", thumb, nods, [over("right", 1)]),
    handCase("gesture-thumbs-up-both", { strokes: [{ arrives: 0.4, lasts: 0.8, hands: { left: thumb, right: thumb } }], wears: nods, also: [over("left", 1), over("right", 1)] }),
    sign("thumbs-down", "left", { fingers: FINGERS.thumbUp, at: { out: 0.15, up: 0.01, ahead: 0.27, fingers: { x: -0.5, y: 0, z: 1 }, palm: { x: 1, y: 0, z: 0.5 } } }, {
      ...pair({ browDown: 0.5, mouthFrown: 0.5 }), mouthShrugLower: 0.25, "head.flexion": 3,
    }, [over("left", -1)]),
    // Over the head, for somebody across the street.
    sign("thumbs-up-overhead", "left", { ...thumb, at: { ...thumb.at!, from: "head", out: 0, up: 0.33, ahead: 0.05 } }, nods, [over("left", 1)]),
    handCase("gesture-ok-sign", {
      wears: nods,
      strokes: [{ arrives: 0.4, lasts: 0.8, meets: [["rightIndexTip", onPart("a", "rightThumbTip")]], hands: { right: { fingers: FINGERS.ring, at: { out: 0.17, up: 0.1, ahead: 0.25, fingers: { x: 0, y: 1, z: 0.15 }, palm: { x: -0.15, y: 0, z: 1 } } } } }],
    }),
    sign("victory-chest-out", "right", victory({ out: 0.17, up: 0.12, ahead: 0.25, fingers: { x: 0, y: 1, z: 0.15 } }, AHEAD), tilts, [spread("right")]),
    sign("victory-cheek-in", "left", victory({ from: "head", out: 0.12, up: 0.04, ahead: 0.13, fingers: { x: -0.25, y: 1, z: 0 } }, BACK), tilts, [spread("left")]),
  ];
}

/** Signs that move while they stand, from one place to another and back. */
function pulses(): readonly IStagedCase[] {
  const pulsed = (name: string, sides: readonly AutoMovieHumanSide[], fingers: fingerBends.IFingers, [near, far]: readonly [handAt.IPlace, handAt.IPlace], count: number, cycle: number, rests: number, wears: playRows.IShown): IStagedCase =>
    handCase(`gesture-${name}`, {
      wears, strokes: swung({ hands: onSides({ fingers, at: near }, sides) }, { hands: onSides({ fingers, at: far }, sides) }, { arrives: 0.4, count, cycle, rests }),
    });
  const horns: readonly [handAt.IPlace, handAt.IPlace] = [
    { out: 0.22, up: 0.25, ahead: 0.18, fingers: { x: 0, y: 1, z: -0.1 }, palm: AHEAD }, { out: 0.22, up: 0.18, ahead: 0.23, fingers: { x: 0, y: 1, z: 0.5 }, palm: { x: 0, y: -0.4, z: 1 } },
  ];
  const claws = (near: Pick<handAt.IPlace, "from" | "out" | "up" | "ahead">, far: Pick<handAt.IPlace, "up" | "ahead">): readonly [handAt.IPlace, handAt.IPlace] => [
    { ...near, fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: -0.1, y: 0, z: 1 } }, { ...near, ...far, fingers: { x: 0, y: 1, z: 0.7 }, palm: { x: -0.1, y: -0.6, z: 1 } },
  ];
  const rocks = { out: 0.22, up: 0.13, ahead: 0.21, fingers: { x: 0, y: 1, z: 0.2 } };
  return [
    pulsed("rock-horns", ["right"], FINGERS.horns, horns, 3, 0.4, 0.3, GRIN),
    pulsed("rock-horns-overhead", ["left"], FINGERS.horns, [{ ...horns[0], from: "head", out: 0.07, up: 0.43, ahead: 0 }, { ...horns[1], from: "head", out: 0.07, up: 0.36, ahead: 0.05 }], 3, 0.4, 0.3, GRIN),
    // The hand rocks about its own length.
    pulsed("shaka", ["left"], FINGERS.shaka, [{ ...rocks, palm: { x: -0.5, y: 0, z: -1 } }, { ...rocks, palm: { x: -1, y: 0, z: 0.3 } }], 3, 0.45, 0.2, SMILE),
    pulsed("claws-cheek", ["left", "right"], FINGERS.claw, claws({ from: "head", out: 0.17, up: 0.05, ahead: 0.2 }, { up: 0.01, ahead: 0.24 }), 1, 0.5, 0.6, { ...GRIN, "chest.flexion": 6 }),
    pulsed("claws-chest", ["left", "right"], FINGERS.claw, claws({ out: 0.17, up: 0.08, ahead: 0.22 }, { up: 0.03, ahead: 0.27 }), 1, 0.5, 0.6, { ...GRIN, "chest.flexion": 6 }),
  ];
}

/** Signs that two hands make together: one is formed and the other one comes to it. */
function joined(): readonly IStagedCase[] {
  const heart = (name: string, arrives: number, place: handAt.IPlace, wears: playRows.IShown): IStagedCase => handCase(`gesture-heart-${name}`, {
    wears, strokes: [{
      arrives, lasts: 1.4, meets: ["ThumbTip", "IndexTip", "MiddleTip"].map((tip) => [`right${tip}`, onPart("a", `left${tip}`)] as const),
      hands: { left: { at: place, fingers: { ...ARCHED, Thumb: [10, 0, 0], Index: [35, 40, 20], Middle: [38, 42, 20] } }, right: { at: place, fingers: ARCHED } },
    }],
    // The heart is open between the palms.
    also: [promised("it is open", here(), at("gesture/stroke0"), { type: "distance", from: onPart("a", "leftPalm"), to: onPart("a", "rightPalm") }, { least: 0.05 })],
  });
  return [
    heart("twoHandHeart", 0.6, { out: 0.06, up: 0.03, ahead: 0.27, fingers: { x: -0.75, y: 1, z: 0 }, palm: { x: -1, y: -0.75, z: 0 } }, SMILE),
    heart("overheadHeart", 0.8, { from: "head", out: 0.07, up: 0.34, ahead: 0, fingers: { x: -1, y: -0.6, z: 0 }, palm: { x: 0.6, y: -1, z: 0 } }, GRIN),
    // The fingers of one upright hand meet the level palm of the other one.
    handCase("gesture-time-out", {
      back: 0.4, strokes: [{
        arrives: 0.4, lasts: 1, meets: [["rightMiddleTip", facing(onPart("a", "leftPalm")), { turnX: TWENTY, turnZ: TWENTY }]],
        hands: { left: { fingers: FINGERS.flat, at: { out: 0.01, up: 0.09, ahead: 0.26, fingers: { x: -1, y: 0, z: 0.2 }, palm: { x: 0, y: -1, z: 0 } } }, right: { fingers: FINGERS.flat } },
      }],
    }),
  ];
}

/** Signs in which a digit lies on another one of its hand: a small heart, crossed fingers, and money. */
function pads(): readonly IStagedCase[] {
  const { Thumb, Middle, Ring, Little } = FINGERS.one;
  const crossing: fingerBends.IFingers = { Thumb, Index: [0, 0, 0, -6], Ring, Little };
  // The pad of the middle finger lies on the back of the index, so both look the same way.
  const behind = (side: AutoMovieHumanSide) => shifted(onPart("a", `${side}IndexPad`), { y: -0.014 });
  const hidden = (name: string, side: AutoMovieHumanSide, on: string): IStagedCase => touchCase(`gesture-cross-fingers-${name}`, {
    touches: [{ arrives: 0.6, lasts: 1.5, ends: [[`${side}HandBack`, on, 45], [`${side}MiddlePad`, facing(behind(side)), 40]], fingers: { [side]: crossing } }], wears: SMILE,
  });
  const rubs = Array.from({ length: 8 }, (_, index): handCase.IStroke => ({
    arrives: index === 0 ? 0.4 : 0.14, meets: [["rightThumbPad", facing(onPart("a", index % 2 === 0 ? "rightIndexPad" : "rightMiddlePad")), tilted(60)]],
    hands: { right: {
      fingers: { Index: [45, 50, 30], Middle: [47, 52, 30], Ring: [70, 80, 50], Little: [70, 80, 50] },
      at: { out: 0.16, up: -0.01, ahead: 0.25, fingers: { x: -0.2, y: 0.6, z: 1 }, palm: { x: -0.3, y: 1, z: 0 } },
    } },
  }));
  return [
    handCase("gesture-heart-fingerHeart", {
      wears: { ...SMILE, "head.abduction": 6 }, strokes: [{
        arrives: 0.4, lasts: 1.4, meets: [["rightThumbPad", facing(onPart("a", "rightIndexPad")), tilted(60)]],
        hands: { right: { fingers: { Index: [30, 45, 30], Middle, Ring, Little }, at: { from: "head", out: 0.14, up: 0, ahead: 0.17, fingers: { x: -0.2, y: 1, z: 0.1 }, palm: { x: -0.1, y: 0, z: 1 } } } },
      }],
    }),
    handCase("gesture-cross-fingers-hopeful", {
      wears: FACES.hopeful, strokes: [{
        arrives: 0.4, lasts: 1.5, meets: [["rightMiddlePad", behind("right"), tilted(40)]],
        hands: { right: { fingers: crossing, at: { out: 0.2, up: 0.12, ahead: 0.22, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.2, y: 0, z: 1 } } } },
      }],
    }),
    // Out of sight, on the loins or higher up at the side.
    hidden("behindBack", "left", "lowerBack"), hidden("kidney", "right", "rightKidney"),
    // The thumb goes from one finger to the next and back, four times.
    handCase("gesture-money-rub", { strokes: [rubs[0]!, ...rubs.slice(1)], wears: FACES.sly }),
  ];
}

/** A tip is drawn past the throat from the other side to the own one, and does not touch it. */
function cuts(): readonly IStagedCase[] {
  const place = (surface: "IndexTip" | "MiddleTip", out: number): handAt.IPlace => ({ from: "neck", surface, out, up: 0.04, ahead: 0.11, fingers: { x: -1, y: 0, z: -0.15 }, palm: { x: 0, y: -1, z: 0 } });
  const cut = (name: string, side: AutoMovieHumanSide, surface: "IndexTip" | "MiddleTip", fingers: fingerBends.IFingers, count: number, slash: number, hold: number, wears: playRows.IShown): IStagedCase => {
    const [first, ...others] = Array.from({ length: count }, (_, index): readonly handCase.IStroke[] => [
      { arrives: index === 0 ? 0.4 : slash, hands: { [side]: { fingers, at: place(surface, -0.06) } } },
      { arrives: slash, lasts: index === count - 1 ? hold : 0, hands: { [side]: { at: place(surface, 0.08) } } },
    ]).flat();
    return handCase(`gesture-cut-throat-${name}`, { strokes: [first!, ...others], wears });
  };
  return [
    cut("threat", "right", "IndexTip", FINGERS.one, 1, 0.3, 0.25, pair({ browDown: 0.72, eyeSquint: 0.4, mouthPress: 0.5 })),
    cut("offAir", "left", "MiddleTip", FINGERS.flat, 3, 0.27, 0, pair({ browDown: 0.35, mouthPress: 0.45, nostrilDilate: 0.3 })),
  ];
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
  const place: handAt.IPlace = { out: 0.15, up: 0.1, ahead: 0.24, fingers: UP, palm: AHEAD };
  const letter = (index: number, middle: number, arrives: number): handCase.IStroke => ({
    arrives, lasts: 0.15, hands: { right: { at: place, fingers: { Index: [index, index, index / 2], Middle: [middle, middle, middle / 2] } } },
  });
  return handCase("expressive-fingerspell", { back: 0.6, strokes: [letter(0, 80, 0.6), letter(0, 0, 0.2), letter(80, 0, 0.2)] });
}

/** A palm comes to a wall that is not there, stays on it and goes away. */
function walls(): readonly IStagedCase[] {
  return (["left", "right"] as const).map((side) => handCase(`expressive-mime-wall-${side}`, {
    back: 0.8, strokes: [{ arrives: 0.8, lasts: 1, hands: { [side]: { fingers: FINGERS.flat, at: { from: "world", out: 0.18, up: 1.42, ahead: 0.34, fingers: UP, palm: AHEAD } } } }],
  }));
}

/** The thumb points up, or down for -1, by at least half of its length. */
function over(side: AutoMovieHumanSide, way: 1 | -1): IAutoMovieStagingCondition {
  return promised(`the ${side} thumb points ${way === 1 ? "up" : "down"}`, here(), at("gesture/stroke0"), {
    type: "angle", a: { type: "world" }, axisA: { x: 0, y: way, z: 0 }, b: onPart("a", `${side}ThumbTip`), axisB: UP,
  }, { most: 60 });
}

/** The two fingers make a V. */
function spread(side: AutoMovieHumanSide): IAutoMovieStagingCondition {
  return promised("the fingers are spread", here(), at("gesture/stroke0"), { type: "distance", from: onPart("a", `${side}IndexTip`), to: onPart("a", `${side}MiddleTip`) }, { least: 0.03 });
}

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const BACK = { x: 0, y: 0, z: -1 };

/** Fingers that meet a palm stand square to it within twenty degrees. */
const TWENTY = { type: "bounded", least: -20, most: 20 } as const;

/** The two fingers of a heart that touch nothing. */
const ARCHED: fingerBends.IFingers = { Ring: [40, 42, 20], Little: [40, 42, 20] };
const { smile: SMILE, grin: GRIN } = FACES;

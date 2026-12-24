import type { AutoMovieHumanSide, IAutoMovieFrameOffset } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { swung } from "./swung";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";

/**
 * What a person does to the own body: pats, rubs, scratches, wipes, slaps, covers and hugs it,
 * rolls the neck and raises the arms.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen.
 *
 * @todo The girdle follows the raised arm alone, so rolled shoulders wait for a way of its own.
 */
export function selfCases(): readonly IStagedCase[] {
  return [...strokes(), ...holds(), neckRoll(), ...raises()];
}

/** The hand goes to and fro on the skin, or off it and down again. */
function strokes(): readonly IStagedCase[] {
  const on = (end: string, place: IAutoMovieFrameOffset, fingers: fingerBends.IFingers): Pick<handCase.IStroke, "hands" | "meets"> =>
    ({ hands: { right: { fingers } }, meets: [[end, facing(place), tilted(50)]] });
  const beside = (site: string, shift: { readonly x?: number; readonly y?: number; readonly z?: number } = {}): IAutoMovieFrameOffset => shifted(onPart("a", site), { x: 0, y: 0, z: 0, ...shift });
  const stroke = (name: string, first: Pick<handCase.IStroke, "hands" | "meets">, second: Pick<handCase.IStroke, "hands" | "meets">, count: number, cycle: number): IStagedCase =>
    handCase(`self-${name}`, { strokes: swung(first, second, { arrives: 0.5, count, cycle }) });
  return [
    // The palm comes down once on arrival and once at the end of each cycle.
    stroke("pat-belly", on("rightPalm", beside("abdomen"), FINGERS.flat), on("rightPalm", beside("abdomen", { y: 0.06 }), FINGERS.flat), 2, 0.45),
    stroke("rub-nape", on("rightPalm", beside("nape"), FINGERS.eased), on("rightPalm", beside("nape", { z: -0.03 }), FINGERS.eased), 3, 0.6),
    // The finger draws from the middle of the forearm to the wrist and back.
    stroke("scratch-forearm", on("rightIndexTip", beside("leftForearm"), FINGERS.one), on("rightIndexTip", beside("leftWrist"), FINGERS.one), 4, 0.4),
    // The back of the hand crosses the forehead once, from the left to the right. The brow looks ahead, so its +X goes to the right.
    handCase("self-wipe-brow", {
      strokes: [{ ...on("rightHandBack", beside("forehead", { x: -0.03 }), FINGERS.eased), arrives: 0.5 }, { ...on("rightHandBack", beside("forehead", { x: 0.03 }), FINGERS.eased), arrives: 0.8 }],
    }),
    touchCase("self-slap-thigh", { touches: [{ arrives: 0.3, lasts: 0.08, ends: [["rightPalm", "rightThighFront", 45]], fingers: { right: FINGERS.flat } }], back: 0.4 }),
  ];
}

/** Both hands lie where they were laid. */
function holds(): readonly IStagedCase[] {
  const both = (name: string, on: (side: AutoMovieHumanSide) => string, also: touchCase.IShown["also"] = []): IStagedCase => touchCase(`self-${name}`, {
    touches: [{ arrives: 0.6, lasts: 1, ends: [["leftPalm", on("left"), 50], ["rightPalm", on("right"), 50]], fingers: { left: FINGERS.eased, right: FINGERS.eased } }], back: 0.6, also,
  });
  return [
    // Each palm lies on the other arm, so the forearms cross over the chest.
    both("hug", (side) => (side === "left" ? "rightUpperArmOuter" : "leftUpperArmOuter"), [
      promised("the forearm is before the chest", here(), during(at("touch0/contact"), at("touch0/leaves")), { type: "distance", from: onPart("a", "sternum"), to: onPart("a", "leftForearm"), along: AHEAD }, { least: 0 }),
    ]),
    both("cover-ears", (side) => `${side}Ear`),
  ];
}

/** The head goes over the front, the left and the right side, twice. */
function neckRoll(): IStagedCase {
  const [front, left, right] = [{ "neck.flexion": 15, "neck.abduction": 0 }, { "neck.flexion": -8, "neck.abduction": -12 }, { "neck.flexion": -8, "neck.abduction": 12 }];
  const none: playRows.IShown = { "neck.flexion": 0, "neck.abduction": 0 };
  return standingCase("self-neck-roll", 0.3 + 0.4 + 2 * 1.2 + 0.35 + 0.3, () => [
    playRows("rolls", 0.3, [[0, none], [0.4, front], ...[0, 1].flatMap((): readonly playRows.IRow[] => [[0.4, left], [0.4, right], [0.4, front]]), [0.35, none]]),
  ]);
}

/** The arms go over the head and stay there, or a fist goes up as often as asked. */
function raises(): readonly IStagedCase[] {
  const over = (side: AutoMovieHumanSide, moment: string) =>
    promised(`the ${side} palm is over the crown`, here(), at(moment), { type: "distance", from: onPart("a", "crown"), to: onPart("a", `${side}Palm`), along: UP }, { least: 0 });
  const pumped = (up: number): handCase.IHand => ({ fingers: FINGERS.fist, at: { out: limbs.arm(0.38), up: limbs.arm(up), ahead: limbs.arm(0.42), fingers: { x: 0, y: 1, z: 0.15 }, palm: { x: -0.3, y: 0, z: -1 } } });
  return [
    handCase("self-stretch", {
      back: 1.2, strokes: [{ arrives: 1.2, lasts: 1.5, hands: onSides({ fingers: FINGERS.flat, at: { out: limbs.arm(0.24), up: limbs.arm(1.29), ahead: limbs.arm(0.1), fingers: { x: 0, y: 1, z: 0 }, palm: { x: -0.4, y: 0, z: 1 } } }) }],
      also: SIDES.map((side) => over(side, "gesture/stroke0")),
    }),
    // The arms make a V: each fist is over the head and outside its shoulder.
    handCase("self-victory", {
      back: 0.7, strokes: [{ arrives: 0.5, lasts: 1.2, hands: onSides({ fingers: FINGERS.fist, at: { out: limbs.arm(0.83), up: limbs.arm(1.1), ahead: limbs.arm(0.03), fingers: { x: 0.55, y: 0.83, z: 0 }, palm: { x: 0, y: 0, z: 1 } } }) }],
      also: SIDES.map((side) => over(side, "gesture/stroke0")),
    }),
    // The fist rises from beside the chest to the height of the face at every pump.
    handCase("self-fist-pump", {
      back: 0.35, strokes: [{ arrives: 0.45, hands: { right: pumped(0.63) } }, ...[0, 1].flatMap((): readonly handCase.IStroke[] => [{ arrives: 0.25, hands: { right: pumped(0.17) } }, { arrives: 0.25, hands: { right: pumped(0.63) } }]), { arrives: 0.25, hands: { right: pumped(0.17) } }],
      also: [0, 2, 4].map((stroke) => promised(`the fist is up at ${stroke}`, here(), at(`gesture/stroke${stroke}`), { type: "distance", from: onPart("a", "sternum"), to: onPart("a", "rightPalm"), along: UP }, { least: 0.15 })),
    }),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

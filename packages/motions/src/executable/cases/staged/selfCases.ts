import type { AutoMovieBodySide, IAutoMovieFrameOffset } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { bodySeen } from "./bodySeen";
import { signCase } from "./signCase";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { standingCase } from "./standingCase";
import { swung } from "./swung";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";

/**
 * What a person does to the own body: pats, rubs, scratches, wipes, slaps, covers and hugs it,
 * rolls the neck and raises the arms.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen.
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
    signCase("self-pat-belly", "patBelly"),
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
  return [
    // Each palm lies on the other arm, so the forearms cross over the chest.
    signCase("self-hug", "hugSelf", {
      also: [bodySeen.past("leftForearm", "sternum", AXES.ahead, ["gesture/shown", "gesture/leaves"], { least: 0 })],
    }),
    signCase("self-cover-ears", "coverEars"),
  ];
}

/** The head goes over the front, the left and the right side, twice. */
function neckRoll(): IStagedCase {
  const [front, left, right] = [{ "neck.flexion": 15, "neck.abduction": 0 }, { "neck.flexion": -8, "neck.abduction": -12 }, { "neck.flexion": -8, "neck.abduction": 12 }];
  // The sides lie a third of a turn either way from front. Their flexion is
  // the centre minus half the amplitude. Complete that arc through the back.
  const amplitude = (front["neck.flexion"] - left["neck.flexion"]) * 2 / 3;
  const back = { "neck.flexion": front["neck.flexion"] - 2 * amplitude, "neck.abduction": 0 };
  const none: playRows.IShown = { "neck.flexion": 0, "neck.abduction": 0 };
  return standingCase("self-neck-roll", 0.3 + 0.4 + 2 * 1.2 + 0.35 + 0.3, () => [
    playRows("rolls", 0.3, [[0, none], [0.4, front], ...[0, 1].flatMap((): readonly playRows.IRow[] => [[0.4, left], [0.2, back], [0.2, right], [0.4, front]]), [0.35, none]]),
  ]);
}

/** The arms go over the head and stay there, or a fist goes up as often as asked. */
function raises(): readonly IStagedCase[] {
  const over = (side: AutoMovieBodySide, moment: string) =>
    bodySeen.past(`${side}Palm`, "crown", AXES.up, moment, { least: 0 });
  const pumped = (up: number): handCase.IHand => ({ fingers: FINGERS.fist, at: { ...limbs.reach(0.38, up, 0.42), fingers: { x: 0, y: 1, z: 0.15 }, palm: { x: -0.3, y: 0, z: -1 } } });
  return [
    handCase("self-stretch", {
      back: 1.2, strokes: [{ arrives: 1.2, lasts: 1.5, hands: onSides({ fingers: FINGERS.flat, at: { ...limbs.reach(0.24, 1.29, 0.1), fingers: AXES.up, palm: { x: -0.4, y: 0, z: 1 } } }) }],
      also: SIDES.map((side) => over(side, "gesture/stroke0")),
    }),
    // The arms make a V: each fist is over the head and outside its shoulder.
    handCase("self-victory", {
      back: 0.7, strokes: [{ arrives: 0.5, lasts: 1.2, hands: onSides({ fingers: FINGERS.fist, at: { ...limbs.reach(0.83, 1.1, 0.03), fingers: { x: 0.55, y: 0.83, z: 0 }, palm: AXES.ahead } }) }],
      also: SIDES.map((side) => over(side, "gesture/stroke0")),
    }),
    // The fist rises from beside the chest to the height of the face at every pump.
    handCase("self-fist-pump", {
      back: 0.35, strokes: [{ arrives: 0.45, hands: { right: pumped(0.63) } }, ...[0, 1].flatMap((): readonly handCase.IStroke[] => [{ arrives: 0.25, hands: { right: pumped(0.17) } }, { arrives: 0.25, hands: { right: pumped(0.63) } }]), { arrives: 0.25, hands: { right: pumped(0.17) } }],
      also: [0, 2, 4].map((stroke) => bodySeen.past("rightPalm", "sternum", AXES.up, `gesture/stroke${stroke}`, { least: limbs.arm(0.259) })),
    }),
  ];
}

import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import type { IStagedCase } from "./IStagedCase";
import { partnerCase } from "./partnerCase";
import { promised } from "./promised";
import { says } from "./says";

/**
 * One person touches another one: pats, taps, strokes, rubs, comforts, kisses and whispers, and
 * once misses on purpose.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen.
 *
 * Fingers that squeeze a shoulder close until they touch it, and the shoulder keeps its shape.
 */
export function partnerTouchCases(): readonly IStagedCase[] {
  return [...pats(), ...rests(), ...rubs(), ...kisses(), ...whispers(), ...moving(), missed()];
}

type IEnd = partnerCase.IEnd;

/** The hand comes down once on arrival and once at the end of each pass. */
function pats(): readonly IStagedCase[] {
  const patted = (name: string, end: IEnd, away: Extract<IEnd["moves"], { readonly type: "pats" }>["away"], count: number, lasts: number, arrives: number = 0.5, also?: partnerCase.IShown["also"]): IStagedCase =>
    partnerCase(name, { touches: [{ arrives, lasts: 0.1, ends: [end] }, { arrives: 0, lasts, ends: [{ ...end, moves: { type: "pats", away, count } }] }], ...(also === undefined ? {} : { also }) });
  const onShoulder: IEnd = { end: "rightPalm", on: "leftShoulderTop", fingers: "eased" };
  return [
    patted("affection-pat-head", { end: "rightPalm", on: "crown", fingers: "eased" }, { y: 0.06 }, 2, 0.9),
    patted("affection-tap-shoulder", { end: "rightIndexPad", on: "leftShoulderTop", fingers: "one" }, { y: 0.05 }, 1, 0.35),
    patted("touch-partner-pat-shoulderLeft", onShoulder, { y: 0.09 }, 2, 0.7, 0.4), patted("social-shoulderPat", onShoulder, { y: 0.08 }, 2, 0.8),
    patted("social-act-shoulder-pat", onShoulder, { y: 0.08 }, 2, 0.8, 0.7, () => [nods(1.1)]),
  ];
}

/** The hand lies where it was laid. */
function rests(): readonly IStagedCase[] {
  const laid = (name: string, ends: partnerCase.ITouch["ends"], lasts: number, arrives: number = 0.5): IStagedCase => partnerCase(name, { touches: [{ arrives, lasts, ends }] });
  const on = (site: string, end: string = "rightPalm", fingers: IEnd["fingers"] = "eased"): IEnd => ({ end, on: site, fingers });
  return [
    laid("affection-cup-cheek", [on("leftCheek")], 1.2), laid("social-comfort", [on("leftShoulderTop")], 0.8), laid("social-firmPress", [on("leftShoulderTop", "rightPalm", "flat")], 0.8),
    laid("touch-partner-tap-shoulderLeft", [on("leftShoulderTop")], 0.2, 0.35), laid("touch-partner-tap-shoulderRight", [on("rightShoulderTop", "leftPalm")], 0.2, 0.35),
    laid("social-act-hand-squeeze", [on("leftHandBack")], 1.2, 0.7),
  ];
}

/** The palm goes along the arm, over the back, or flicks something off a shoulder. */
function rubs(): readonly IStagedCase[] {
  const behind: partnerCase.IShown["partner"] = { z: 0.45, facing: 0 };
  const rubbed = (name: string, way: Extract<IEnd["moves"], { readonly type: "rubs" }>["way"], lasts: number): IStagedCase =>
    partnerCase(name, { partner: behind, touches: [{ arrives: 0.7, lasts, ends: [{ end: "rightPalm", on: "upperBack", fingers: "eased", moves: { type: "rubs", way } }] }] });
  const stroked = (on: string, arrives: number): partnerCase.ITouch => ({ arrives, lasts: 0.05, ends: [{ end: "rightPalm", on, fingers: "eased" }] });
  const [rounds, corners, radius] = [3, 8, 0.065];
  const circle = Array.from({ length: rounds * corners + 1 }, (_, index): partnerCase.IPoint => {
    const angle: number = (2 * Math.PI * index) / corners;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
  return [
    partnerCase("affection-stroke-arm", { touches: [stroked("leftUpperArmOuter", 0.5), ...[0, 1, 2].flatMap(() => [stroked("leftForearm", 0.35), stroked("leftUpperArmOuter", 0.35)])] }),
    rubbed("affection-rub-back", [[0, 0], [0.05, 0], [0, 0], [0.05, 0], [0, 0], [0.05, 0], [0, 0]], 2.1),
    rubbed("social-act-back-rub", [circle[0]!, circle[1]!, ...circle.slice(2)], 3.3),
    rubbed("social-act-back-rub-vertical", [[0, -0.065], [0, 0.065], [0, -0.065], [0, 0.065], [0, -0.065], [0, 0.065], [0, -0.065]], 3.3),
    partnerCase("social-flickOff", {
      touches: [
        { arrives: 0.5, lasts: 0.05, ends: [{ end: "rightIndexPad", on: "leftShoulderTop", fingers: "one" }] },
        { arrives: 0.15, lasts: 0.1, ends: [{ end: "rightIndexPad", on: "leftShoulderTop", shift: { x: 0.08 }, moves: { type: "misses", by: 0.04 } }] },
      ],
    }),
  ];
}

/** The mouth lies on a cheek, a forehead or a mouth, while the hands frame the other one. */
function kisses(): readonly IStagedCase[] {
  const kissed = (name: string, on: string, lasts: number, { arrives = 0.7, frames = [], ...more }: { readonly arrives?: number; readonly frames?: readonly IEnd[] } & Pick<partnerCase.IShown, "partner" | "back" | "wears"> = {}): IStagedCase =>
    partnerCase(name, { back: 0.6, wears: FACES.kiss, ...more, touches: [{ arrives, lasts, ends: [{ end: "mouth", on, tilt: 50 }, ...frames] }] });
  const shoulders: readonly IEnd[] = [{ end: "leftPalm", on: "rightShoulderTop", fingers: "eased" }, { end: "rightPalm", on: "leftShoulderTop", fingers: "eased" }];
  const cheeks: readonly IEnd[] = [{ end: "leftPalm", on: "rightCheek", fingers: "eased" }, { end: "rightPalm", on: "leftCheek", fingers: "eased" }];
  const waist: readonly IEnd[] = [{ end: "leftPalm", on: "rightHip", fingers: "eased" }, { end: "rightPalm", on: "leftHip", fingers: "eased" }];
  // The head rolls to one side, so that the noses lie beside each other.
  const rolled = { ...FACES.kiss, "head.abduction": 12 };
  return [
    kissed("affection-kiss-forehead", "forehead", 0.6, { partner: { person: "f-small", z: 0.45 }, back: 0.7 }), kissed("touch-kiss-cheek", "rightCheek", 0.4, { arrives: 0.45, back: 0.45 }),
    kissed("social-cheekKiss", "leftCheek", 0.8, { arrives: 0.5, back: 0.4 }), kissed("social-foreheadKiss", "forehead", 0.8, { arrives: 0.5, back: 0.4 }),
    kissed("social-act-kiss-cheek", "leftCheek", 1.2, { frames: shoulders }), kissed("social-act-kiss-forehead", "forehead", 1.2, { frames: shoulders }),
    // The other cheek follows half a second later.
    partnerCase("social-act-kiss-double", {
      back: 0.6, wears: FACES.kiss,
      touches: [{ arrives: 0.7, lasts: 1.2, ends: [{ end: "mouth", on: "leftCheek", tilt: 50 }, ...shoulders] }, { arrives: 0.5, lasts: 1.2, ends: [{ end: "mouth", on: "rightCheek", tilt: 50 }] }],
    }),
    kissed("social-act-lip-kiss", "mouth", 1.2, { frames: cheeks, wears: rolled, partner: { z: 0.42 } }), kissed("social-act-lip-kiss-passionate", "mouth", 1.2, { frames: waist, wears: rolled, partner: { z: 0.42 } }),
  ];
}

/** The mouth stays some centimetres off the ear. */
function whispers(): readonly IStagedCase[] {
  const whispered = (name: string, by: number, more: readonly IEnd[] = [], also?: partnerCase.IShown["also"]): IStagedCase =>
    partnerCase(name, { back: 0.6, touches: [{ arrives: 0.7, lasts: 1.2, ends: [{ end: "mouth", on: "leftEar", tilt: 45, moves: { type: "misses", by } }, ...more] }], also: () => [says("whispers", "a", at("touch0/contact"), 1.1, 0.5), ...(also?.() ?? [])] });
  return [
    whispered("social-whisper", 0.004),
    // The hollow hand shields the mouth, and the other one bends to listen.
    whispered("social-act-whisper-listen", 0.03, [{ end: "leftPalm", on: "leftCheek", shift: { y: 0.09 }, fingers: "cupped" }], () => [leansTo({ z: 0.05 }, 0.7, 1.2)]),
  ];
}

/** The touch goes on while the other one shifts to the own right. */
function moving(): readonly IStagedCase[] {
  const shifts = () => [leansTo({ x: 0.08 }, 1.9, 0.4)];
  return [
    partnerCase("social-comfort-moving", { back: 0.6, touches: [{ arrives: 0.7, lasts: 1.2, ends: [{ end: "rightPalm", on: "leftShoulderTop", fingers: "eased" }] }], also: shifts }),
    partnerCase("social-act-kiss-cheek-moving", { back: 0.6, wears: FACES.kiss, touches: [{ arrives: 0.7, lasts: 1.2, ends: [{ end: "mouth", on: "leftCheek", tilt: 50 }] }], also: shifts }),
  ];
}

/** A slap that is meant to miss. */
function missed(): IStagedCase {
  return partnerCase("touch-staged-miss", {
    touches: [{ arrives: 0.45, lasts: 0.4, ends: [{ end: "rightPalm", on: "leftCheek", fingers: "flat", moves: { type: "misses", by: 0.06 } }] }],
    also: () => [promised("the palm stays off the cheek", here(), at("touch0/contact"), { type: "distance", from: onPart("b", "leftCheek"), to: onPart("a", "rightPalm") }, { least: 0.05 })],
  });
}

/** The chest of `b` goes some metres to the own right and ahead, and comes back. */
function leansTo(shift: { readonly x?: number; readonly z?: number }, arrives: number, lasts: number): IAutoMovieStagingStatement {
  const chest = onPart("b", "chest");
  const stood = held(chest, STAGE_START);
  return AutoMovieMotionReach.through({
    id: "leans", location: here(), from: at(STAGE_START.id, 0.3),
    targets: [
      { end: chest, target: shifted(stood, { ...shift, ...(shift.x === undefined ? {} : { x: -shift.x }) }), arrives, stance: UNSTATED },
      { end: chest, target: stood, arrives: lasts + 0.4, stance: UNSTATED },
    ],
  });
}

/** The head of `a` nods once. */
function nods(when: number): IAutoMovieStagingStatement {
  const head = onPart("a", "head");
  const level = { frame: head, axis: AXES.ahead, within: 2 } as const;
  return AutoMovieMotionReach.look({ ...level, id: "nods", location: here(), from: at(STAGE_START.id, when), toward: shifted(held(head, STAGE_START), { y: -0.18, z: 1 }), arrives: 0.3, lasts: 0.1 });
}

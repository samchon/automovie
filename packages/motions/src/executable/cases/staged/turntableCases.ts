import { AutoMovieArchetypeDjDeck, AutoMovieArchetypeHeadphones } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { handAt } from "./handAt";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { pulsed } from "./pulsed";

/**
 * A turntable that is cued, scratched and mixed, a cup of the headphones that goes to the ear and
 * back to the neck, and a knob that one hand turns while the other one is up.
 *
 * All places, travels and seconds are chosen.
 */
export function turntableCases(): readonly IStagedCase[] {
  return [mixed(), listens(), ownStage()];
}

function deck(): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeDjDeck.create({ location: here(), id: "deck", ...AutoMovieArchetypeDjDeck.REFERENCE }), at: { x: 0, y: 0.95, z: 0.5 }, facing: 180, fixed: true });
}

/** A fingertip works a control of the deck from a second on. */
function works(side: AutoMovieHumanSide, control: string, from: number, values: propAct.IDrives["values"]): IAutoMovieStagingGroup {
  return propAct.drives({ id: `${side} works ${control}`, from: at(STAGE_START.id, from - 0.4), join: { a: onPart("deck", control), b: facing(onPart("a", `${side}IndexPad`)), hold: propAct.nearly(50) }, joint: ["deck", control], arrives: 0.4, values, lasts: 0.05 });
}

/** The palm goes up over the shoulder some times. */
function pumps(from: IAutoMovieInstantReference, count: number, beat: number): IAutoMovieStagingGroup {
  const raised = (up: number, arrives: number) => propAct.comes(onPart("a", "rightPalm"), handAt("right", { from: "world", out: 0.3, up, ahead: 0.3, fingers: AXES.up, palm: AXES.ahead }), arrives, propAct.nearly(20));
  const [first, ...others] = Array.from({ length: count }, (_, index) => [raised(1.75, index === 0 ? beat : beat / 2), raised(1.6, beat / 2)]).flat();
  return propAct.passes("pumps", from, [first!, ...others]);
}

/** The whole body nods the beat. */
function nods(start: number, count: number, beat: number): IAutoMovieStagingGroup {
  return playRows("nods", start, pulsed({ "head.flexion": 0, "chest.flexion": 0 }, [{ "head.flexion": 9, "chest.flexion": 3 }], { count, seconds: beat }));
}

/** Four bars: a cue, a scratch under the fader, a build and the drop. */
function mixed(): IStagedCase {
  const [lead, beat] = [1.2, 60 / 124];
  const bar = (index: number): number => lead + 4 * index * beat;
  const back = Array.from({ length: 4 }, (): readonly propAct.IWorked[] => [[-25, beat / 2], [20, beat / 2]]).flat();
  return companyCase("ensemble-dj-mix", {
    seconds: bar(4) + 1, things: () => [deck()],
    does: () => [
      nods(lead, 16, beat), works("right", "rightPlatter", bar(0) + beat, [[-30, beat], [30, beat], [0, beat]]), works("left", "crossfader", bar(1) + beat, [[-0.025, 0.1], [0.025, 2 * beat]]),
      propAct.drives({
        id: "scratches", from: at(STAGE_START.id, bar(1) - 0.35), join: { a: onPart("deck", "rightPlatter"), b: facing(onPart("a", "rightMiddlePad")), hold: propAct.nearly(50) }, joint: ["deck", "rightPlatter"], arrives: 0.35, lasts: 0.05, values: [[20, 0.1], ...back.slice(0, 7)],
      }),
      works("right", "channelFaderRight", bar(2) + beat, [[-0.02, 0.1], [0.02, 1.5 * beat], [0.02, 0.5 * beat]]), propAct.home(at("left works crossfader/end"), "left"), pumps(at("right works channelFaderRight/end"), 4, beat),
      promised("the hand is up on the drop", here(), at("pumps/arrival2"), { type: "distance", from: onPart("a", "rightShoulderTop"), to: onPart("a", "rightPalm"), along: AXES.up }, { least: limbs.arm(0.259) }),
    ],
  });
}

/** The left cup comes off the neck to the ear for some beats. */
function listens(): IStagedCase {
  const [lead, beat] = [1.2, 60 / 100];
  const seat = onPart("headphones", "leftEarSeat");
  const worn = shifted(onPart("a", "neck"), { y: 0.03, z: 0.13 }, turnedBy("x", -90));
  return companyCase("ensemble-dj-headphones", {
    seconds: lead + 4 * beat + 1.2,
    things: () => [deck(), inHand.placed(placeModel({ declaration: AutoMovieArchetypeHeadphones.create({ location: here(), id: "headphones", kind: "overEar", ...AutoMovieArchetypeHeadphones.REFERENCE.overEar }), at: { x: 0, y: 0, z: 0 } }))],
    does: () => [
      nods(lead, 4, beat), inHand.holds("headphones", { a: onPart("headphones"), b: worn }, at("takes/lifts")),
      propAct.takes({
        id: "takes", from: at(STAGE_START.id, lead + 0.3), thing: "headphones", grip: barGrip.join("left", { on: onPart("headphones", "leftCup"), radius: 0.02 }), lies: null, arrives: beat - 0.4, loads: 0.1, closes: { side: "left", open: "cupped" }, holds: at("puts/leaves"),
        carry: propAct.comes(seat, facing(onPart("a", "leftEar")), beat, propAct.nearly(40)), stays: 0.75 * beat,
      }),
      propAct.puts({ id: "puts", from: at("takes/way/carries/end"), thing: "headphones", on: facing(worn), arrives: 0.8 * beat, releases: 0.15, returns: { side: "left" } }),
      works("right", "rightPlatter", lead + beat, [[-20, beat], [20, beat], [0, beat]]),
      promised("the cup is at the ear", here(), at("takes/end"), { type: "distance", from: onPart("a", "leftEar"), to: seat }, { most: 0.02 }),
    ],
  });
}

/** The left hand turns the middle knob down and back under the raised right one. */
function ownStage(): IStagedCase {
  const [lead, beat] = [1.2, 60 / 110];
  return companyCase("ensemble-dj-own-stage", {
    seconds: lead + 4 * beat + 1, things: () => [deck()],
    does: () => [
      nods(lead, 4, beat), works("left", "eqMidRight", lead + beat, [[-60, beat], [0, beat]]), propAct.home(at("left works eqMidRight/end"), "left"), pumps(at(STAGE_START.id, lead), 3, beat),
      promised("the hand is up", here(), at("pumps/arrival2"), { type: "distance", from: onPart("a", "rightShoulderTop"), to: onPart("a", "rightPalm"), along: AXES.up }, { least: limbs.arm(0.259) }),
    ],
  });
}

import { AutoMovieArchetypeCymbal, AutoMovieArchetypeDrumKit, AutoMovieArchetypeInstrument, AutoMovieArchetypeSideDrum } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { placeSitter } from "./placeSitter";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { sitsStill } from "./sitsStill";

/**
 * A stick is raised, meets a drum or a cymbal and comes off it again, once and through two bars.
 *
 * All places and seconds are chosen. The heads, the plates and the pedals stand still under a stroke.
 */
export function drumCases(): readonly IStagedCase[] {
  return [
    struck("percussion-side-drum", "head", () => placeModel({ declaration: AutoMovieArchetypeSideDrum.create({ location: here(), id: "drum" }, 1), at: { x: -0.15, y: 0.62, z: 0.45 }, fixed: true })),
    struck("percussion-cymbal", "edge", () => placeModel({ declaration: AutoMovieArchetypeCymbal.create({ location: here(), id: "drum", ...PLATE }), at: { x: -0.15, y: 0, z: 0.65 }, fixed: true })),
    rock(),
  ];
}

/** A plate a metre over the floor on its stand, metres and kilograms. */
const PLATE = { height: 1, thickness: 0.002, joint: 0.18, leg: 0.009, bellRadius: 0.055, bellRise: 0.022, mastRadius: 0.011, reach: 0.25, mass: 3.6 } as const;

/** Seconds in which a stick comes down, and in which it springs back. */
const FALL: number = 0.15;

/** One stroke of the right stick from some centimetres over the surface. */
function struck(name: string, site: string, drum: () => IPlacedModel): IStagedCase {
  const [surface, raised] = [onPart("drum", site), 0.12];
  return companyCase(name, {
    seconds: 1.4, things: () => [drum(), stick("right")],
    does: () => [
      ...held("right"), ...strokes("right", [[surface, 0.3 + 0.25 + FALL]], raised),
      promised("the stick is off again", here(), at("right stroke0/end"), { type: "distance", from: surface, to: onPart("right", "face"), along: { x: 0, y: 1, z: 0 } }, { least: 0.05 }),
    ],
  });
}

/**
 * The right stick has the crash on the first beat and the closed cymbals on the others, crossed over the left one, which has
 * the snare. Both feet come onto their pedals before the first beat and stay there.
 */
function rock(): IStagedCase {
  const [lead, beat] = [1.2, 60 / 100];
  const on = (site: string, count: number): INote => [onPart("kit", site), lead + (count - 1) * beat];
  return companyCase("ensemble-drums-rock", {
    seconds: lead + 8 * beat + 0.6, persons: [],
    things: (person) => [
      placeModel({ declaration: AutoMovieArchetypeDrumKit.create({ location: here(), id: "kit", ...AutoMovieArchetypeDrumKit.REFERENCE }), at: { x: 0, y: 0, z: 0 }, fixed: true }),
      placeSitter({ id: "a", person, on: { x: 0, y: AutoMovieArchetypeDrumKit.REFERENCE.throneHeight, z: 0 } }), stick("left"), stick("right"),
    ],
    does: () => [
      sitsStill("a", here(), onPart("kit", "seat"), null), ...onPedal("left", "hiHatPlate"), ...onPedal("right", "kickPlate"), ...held("left"), ...held("right"),
      ...strokes("right", [on("crashCymbal", 1), ...[2, 3, 4, 5, 6, 7, 8].map((count) => on("hiHat", count))], 0.2), ...strokes("left", [2, 4, 6, 8].map((count) => on("snare", count)), 0.12),
    ],
  });
}

/** A sole comes from above onto the plate of a pedal and rests on it to the end. */
function onPedal(side: AutoMovieHumanSide, plate: string): readonly IAutoMovieStagingGroup[] {
  const [sole, pedal] = [facing(onPart("a", `${side}Sole`)), onPart("kit", plate)];
  const hold = propAct.nearly(20);
  return [
    propAct.leads(`${side} foot comes`, STAGE_START, sole, [[shifted(pedal, { y: 0.04 }), 0.4], [pedal, 0.2]], hold),
    propAct.joins(`${side} foot rests`, at(`${side} foot comes/end`), { a: pedal, b: sole, hold: { ...hold, turnY: { type: "kept", at: at(`${side} foot comes/end`) } } }, null),
  ];
}

/** What is struck, and at which second of the staging. */
type INote = readonly [on: IAutoMovieFrameReference, when: number];

/** The bead stands over each surface, falls on it, and springs back over it. */
function strokes(side: AutoMovieHumanSide, notes: readonly INote[], raised: number): readonly IAutoMovieStagingGroup[] {
  const bead = onPart(side, "face");
  const over = (on: IAutoMovieFrameReference, height: number, arrives: AutoMovieMotionReach.IThrough.IPlace["arrives"]): AutoMovieMotionReach.IThrough.IPlace => ({ end: bead, target: facing(shifted(on, { y: height })), hold: propAct.nearly(45), arrives, stance: UNSTATED });
  return notes.flatMap(([on, when], index) => {
    const from: IAutoMovieInstantReference = index === 0 ? at(STAGE_START.id, 0.3) : at(`${side} stroke${index - 1}/end`);
    const before: number = index === 0 ? 0.3 : notes[index - 1]![1] + 0.02 + FALL;
    return [
      propAct.passes(`${side} rises${index}`, from, [over(on, raised, when - FALL - before)]),
      propAct.presses(`${side} hits${index}`, at(`${side} rises${index}/end`), bead, [[on, FALL, 0.02]], { clear: 0.02, hold: propAct.nearly(45) }),
      propAct.passes(`${side} stroke${index}`, at(`${side} hits${index}/end`), [over(on, raised, FALL)]),
    ];
  });
}

function held(side: AutoMovieHumanSide): readonly IAutoMovieStagingGroup[] {
  return [inHand.round(side, side, "grip", 0.007), handShown({ side, shape: "gripped", from: STAGE_START, lasts: null })];
}

/** A stick whose id is the side of the hand that has it. */
function stick(side: AutoMovieHumanSide): IPlacedModel {
  return inHand.placed(placeModel({
    declaration: AutoMovieArchetypeInstrument.createDrumstick({ location: here(), id: side, bead: 0.009, grip: 0.105, shaftFraction: 0.8, neckRatio: 0.55, mass: 0.05 }), at: { x: 0, y: 0, z: 0 },
  }));
}

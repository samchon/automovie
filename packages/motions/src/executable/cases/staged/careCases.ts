import { AutoMovieArchetypeInfant, AutoMovieArchetypeTable } from "@automovie/archetypes";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionCarrying } from "../../../templates/interaction/carrying/AutoMovieMotionCarrying";
import { AXES } from "./AXES";
import { CHEST_START } from "./CHEST_START";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { gaitOf } from "./gaitOf";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { knelt } from "./knelt";
import { liesOnBack } from "./liesOnBack";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";

/**
 * Hands that press a chest, hold an infant and carry a table with somebody else.
 *
 * All places and seconds are chosen, except the count, the rate and the depth of the compressions.
 */
export function careCases(): readonly IStagedCase[] {
  return [presses(), holdsInfant(), movesTable()];
}

/** The shoulder is tapped, the breastbone pressed thirty times, and the head tipped back by forehead and chin. */
function presses(): IStagedCase {
  const { count, seconds, depth } = COMPRESSIONS;
  const rib = onPart("b", "sternum");
  const lower = onPart("a", "leftPalm");
  const on = (site: string, arrives: number) => propAct.comes(lower, facing(onPart("b", site)), arrives, propAct.nearly(40));
  return knelt("care-cpr", "both", {
    seconds: 0.6 + 1 + 0.6 + seconds + 0.6 + 1.5 + 1,
    // Across before the knees, the head to the left of who kneels.
    things: (person) => [liesOnBack.placed({ id: "b", person, at: { x: -0.35, y: 0, z: 0.05 }, facing: -90 })],
    does: (from) => [
      liesOnBack.stays("b"),
      propAct.shapes("flat", from, "left", FINGERS.flat, 0.4, null), propAct.shapes("flat too", from, "right", FINGERS.flat, 0.4, null),
      propAct.brings("taps", from, [on("rightShoulderTop", 0.6)], 1), propAct.passes("sets", at("taps/end"), [on("sternum", 0.6)]),
      AutoMovieMotionReach.repeat({
        id: "presses", location: here(), from: at("sets/end"), touches: [], period: { least: seconds / count, most: seconds / count }, count,
        places: [
          { end: lower, target: facing(shifted(held(rib, at("sets/end")), { y: -depth })), share: 0.5, sets: 1 }, { end: lower, target: facing(held(rib, at("sets/end"))), share: 1, sets: null },
        ],
      }),
      // The breastbone goes down and comes back under the palm.
      AutoMovieMotionPosture.groove({
        id: "chest gives way", location: here(), from: at("sets/end"), period: { least: seconds / count, most: seconds / count }, count,
        voices: [{ phase: 0, body: "b", ramp: 0, pace: { type: "keyed" }, keys: [{ share: 0, values: [{ of: "compression", value: 0 }] }, { share: 0.5, values: [{ of: "compression", value: depth }] }, { share: 1, values: [{ of: "compression", value: 0 }] }] }],
      }),
      propAct.brings("lies over", at("taps/end"), [propAct.comes(onPart("a", "rightPalm"), facing(onPart("a", "leftHandBack")), 0.6, propAct.nearly(20))], at("presses/end")),
      propAct.brings("tips", at("presses/end"), [on("forehead", 0.6), propAct.comes(onPart("a", "rightPalm"), facing(onPart("b", "chin")), 0.6, propAct.nearly(60))], 1.5),
      promised("the palm goes down", here(), at("presses/begin", seconds / count / 2), { type: "distance", from: held(lower, at("sets/end")), to: lower, along: AXES.up }, { most: -0.8 * depth }),
    ],
  });
}

/**
 * One set of chest compressions on an adult: thirty, at 110 a minute, each 50 mm deep.
 *
 * The guideline asks for 100 to 120 a minute, for at least 50 mm and not more than 60 mm on an adult, and for thirty before two breaths. The rate is the middle of its range and the depth its least.
 * On an infant or a child it asks for a third of the depth of the chest, about 40 mm and 50 mm.
 *
 * @reference 2025 American Heart Association Guidelines for Cardiopulmonary Resuscitation and Emergency Cardiovascular Care, Part 7, Adult Basic Life Support, and Part 6, Pediatric Basic Life Support.
 */
const COMPRESSIONS = { count: 30, seconds: (30 / 110) * 60, depth: 0.05 } as const;

/** The seat of the bundle in the left hand, its head at the bend of that arm, the right palm behind its back. */
function holdsInfant(): IStagedCase {
  const infant = onPart("infant");
  // The body runs up to the left, and the face looks up and a little at who holds it.
  const lies = shifted(shifted(CHEST_START, limbs.arms({ x: -0.17, y: -0.19, z: 0.47 }), turnedBy("z", -70)), undefined, turnedBy("y", -110));
  return companyCase("care-hold-infant", {
    seconds: 3.4,
    things: () => [inHand.placed(placeModel({
      declaration: AutoMovieArchetypeInfant.create({ location: here(), id: "infant", length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1 }), at: { x: 0, y: 0, z: 0 },
    }))],
    does: () => [
      inHand.pinched("infant", { side: "left", out: AXES.down, fingers: AXES.ahead, before: {} }), propAct.shapes("bears", STAGE_START, "left", FINGERS.cupped, 0.3, null),
      propAct.brings("holds", at(STAGE_START.id, 0.3), [comesTo(infant, lies, 0.7), propAct.comes(onPart("a", "rightPalm"), facing(onPart("infant", "back")), 0.7, propAct.nearly(30))], 2),
      seen.apart(onPart("infant", "head"), onPart("a", "leftLowerArm"), ["holds/brought", "holds/end"], { most: 0.25 }),
    ],
  });
}

/** Two people take a table at its long edges and carry it a metre, one of them ahead and the other one back. */
function movesTable(): IStagedCase {
  const [height, depth, top] = [0.75, 0.7, 0.03];
  const gait = { step: 0.28, seconds: 0.55, steps: 4 } as const;
  const rests = { x: 0, y: 0, z: 0.7 } as const;
  const under = (person: string, side: AutoMovieHumanSide): IAutoMovieMotionJoin => {
    const across: number = person === "a" ? -1 : 1;
    return gripOf({
      person, side, on: onPart("table"), at: { x: (side === "left" ? -0.25 : 0.25) * across, y: height - top, z: (across * depth) / 2 }, out: AXES.down, fingers: { x: 0, y: 0, z: -across }, before: { z: 0.06 },
    });
  };
  const others = ([["a", "right"], ["b", "left"], ["b", "right"]] as const).map(([person, side]) => ({ grip: under(person, side), closes: null }));
  return companyCase("care-furniture-move", {
    seconds: 0.3 + 0.8 + 0.2 + 1.2 + gaitOf.lasts(gait) + 1.2 + 0.4,
    persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 2 * rests.z }, facing: 180, moves: true }],
    things: () => [placeModel({ declaration: AutoMovieArchetypeTable.create({ location: here(), id: "table", kind: "dining", height, length: 0.8, depth, top, mass: 20 }, 1), at: rests })],
    does: () => [
      standsUntil("a", at("goes/begin")), standsUntil("b", at("goes back/begin")),
      AutoMovieMotionCarrying.lift({
        id: "lifts", location: here(), from: at(STAGE_START.id, 0.3), support: { a: worldAt(rests), b: facing(onPart("table")), clear: 0.05 }, grip: under("a", "left"), closes: null, others,
        arrives: 0.8, loads: 0.2, holds: at("sets down/leaves"), carry: comesTo(onPart("table"), worldAt({ ...rests, y: 0.12 }), 1.2), stays: 0, stance: UNSTATED,
      }),
      AutoMovieMotionCarrying.carry({
        id: "goes", location: here(), from: at("lifts/end"), grips: [], steps: gaitOf(gait), arrival: null,
        keeps: comesTo(onPart("table"), shifted(onPart("a"), { y: limbs.leg(-0.88), z: rests.z }), 0.4),
      }),
      AutoMovieMotionPassage.steps({ id: "goes back", location: here(), from: at("lifts/end"), ...gaitOf({ ...gait, person: "b", way: -1 }) }),
      AutoMovieMotionCarrying.setDown({
        id: "sets down", location: here(), from: at("goes/end"), grip: null, place: { a: worldAt({ ...rests, z: rests.z + (gait.steps - 0.5) * gait.step }), b: facing(onPart("table")), clear: 0.05 },
        arrives: 1.2, releases: 0.2, opens: null, returns: null, stays: null, others: [], stance: UNSTATED,
      }),
      seen.moved(onPart("table"), "goes/begin", "goes/end", { least: 0.9, most: 1.1 }, seen.AHEAD),
    ],
  });
}

import { AutoMovieArchetypeDog, AutoMovieArchetypePetBowl } from "@automovie/archetypes";
import type { IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bendCase } from "./bendCase";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import type { goesOn } from "./goesOn";
import { gripOf } from "./gripOf";
import { knelt } from "./knelt";
import { letsOut } from "./letsOut";
import { limbs } from "./limbs";
import { propAct } from "./propAct";
import { runsOut } from "./runsOut";
import { seated } from "./seated";
import { tableAt } from "./tableAt";

const { REFERENCE, create } = AutoMovieArchetypePetBowl;

/**
 * A bowl that is filled at a bench and set down on the floor, and a dog that is stroked and
 * scratched from the four postures in which a hand comes down to it.
 *
 * All places, degrees and seconds are chosen.
 *
 * The bag and the sack hold less food by what is poured and scooped out of them.
 */
export function animalCareCases(): readonly IStagedCase[] {
  return [poursAndServes(), scoopsAndServes(), stoops(), crouches(), kneels(), sits(), scratches()];
}

const TOP: number = 0.92;

/** The bowl as it stands on the floor beside the right foot. */
const SERVED = { x: -0.32, y: 0, z: 0.22 } as const;

/** The bowl with its rim toward the performer, turned by half a turn. */
function bowlAt(place: IAutoMovieVector3) {
  return shifted(worldAt(place), undefined, turnedBy("y", 180));
}

/** The bowl is lifted by its rim, comes beside the body and down to the floor with it. `from` is a second of the staging. */
function serves(x: number, from: number): readonly IAutoMovieStagingStatement[] {
  const { height, rimDiameter } = REFERENCE.bowl;
  const bowl = onPart("bowl");
  return [
    propAct.takes({
      id: "takes bowl", from: at(STAGE_START.id, from), thing: "bowl", lies: bowlAt({ x, y: TOP, z: 0.5 }), arrives: 0.6, holds: at("serves/leaves"),
      // The fingers reach over the wall toward the middle of the bowl.
      grip: gripOf({ on: bowl, at: { x: 0, y: height, z: rimDiameter / 2 }, out: AXES.up, fingers: AXES.back }),
      carry: comesTo(bowl, bowlAt({ x: 0, y: TOP + 0.12, z: 0.42 }), 0.6),
    }),
    propAct.puts({
      id: "serves", from: at("takes bowl/end"), thing: "bowl", on: bowlAt(SERVED), hold: {}, arrives: 1.1, releases: 0.2, returns: { arrives: 1 },
      through: [comesTo(bowl, bowlAt({ ...SERVED, y: 0.7, z: 0.24 }), 0.7)],
    }),
    seen.moved(bowl, "serves/contact", ["serves/contact", "serves/end"], { most: 0.005 }), seen.bent("leftLowerLeg", "serves/contact", 85, 140),
  ];
}

/** The body goes down as the bowl does, and stands again. */
function serving(name: string, seconds: number, more: Omit<goesOn.IMore, "seconds">): IStagedCase {
  // Reach, load, lift and the way aside come before the way down.
  return bendCase(name, { stands: seconds + 0.6 + 0.15 + 0.6 + 0.5, lowers: 1.3, stays: 0.2, rises: 1, low: { ...bendCase.CROUCH, chest: limbs.legs({ x: -0.07, z: 0.22 }) }, flat: false }, { tables: [BENCH], ...more });
}

/** The left hand tips the bag over the bowl. */
function poursAndServes(): IStagedCase {
  const { bagWidth, bagDepth, bagHeight } = REFERENCE.foodBag;
  /** Share of the bag that is poured, and metres from its mouth into the bowl. */
  const [share, gap] = [0.15, 0.12] as const;
  const place: IAutoMovieVector3 = { x: 0.28, y: TOP, z: 0.52 };
  const times = { approach: 0.8, tip: 0.6, flow: 1.4, right: 0.6 } as const;
  const poured: number = 0.3 + 0.7 + 0.15 + 0.3 + times.approach + times.tip + times.flow + times.right + 0.8 + 0.4;
  return serving("animal-care-pour-and-serve", poured, {
    things: () => [bowl(0), placeModel({ declaration: create({ location: here(), id: "bag", kind: "foodBag", ...REFERENCE.foodBag, stream: { flow: letsOut.flow(share * bagWidth * bagDepth * bagHeight, times.flow), speed: 0.3, falls: gap } }), at: place })],
    does: () => [
      propAct.shapes("spreads", BEGIN, "left", FINGERS.cupped, 0.5, at("puts bag/leaves")),
      propAct.takes({
        id: "takes bag", from: BEGIN, thing: "bag", lies: worldAt(place), arrives: 0.7, closes: { side: "left", digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" },
        grip: gripOf({ side: "left", on: onPart("bag"), at: { x: bagWidth / 2, y: bagHeight / 2, z: 0 }, out: AXES.left, fingers: AXES.ahead, before: {} }),
        holds: at("puts bag/leaves"), carry: comesTo(onPart("bag"), worldAt({ ...place, y: TOP + 0.15 }), 0.3),
      }),
      AutoMovieMotionHandling.pour({
        id: "pours", location: here(), from: at("takes bag/end"), lip: onPart("bag", "mouth"), mouth: onPart("bowl", "inside"), gap, times,
        upright: { turnX: ZERO, turnZ: ZERO }, tipped: { turnX: { type: "held", value: 105 }, turnZ: ZERO }, stance: UNSTATED,
      }),
      ...runsOut("bag", at("pours/tipped"), times.flow, share), ...letsOut("bag", at("pours/tipped"), letsOut.once(times.flow)),
      propAct.puts({ id: "puts bag", from: at("pours/end"), thing: "bag", on: worldAt(place), arrives: 0.8, returns: { side: "left", arrives: 0.4 } }),
      ...serves(0, poured),
    ],
  });
}

/** A scoop dips into an open sack, comes up full and is emptied over the bowl. */
function scoopsAndServes(): IStagedCase {
  const { cupDiameter, handleLength, handleThickness, cupDepth } = REFERENCE.foodScoop;
  const lies: IAutoMovieVector3 = { x: 0.02, y: TOP, z: 0.6 };
  // The handle of the scoop runs from the cup to the performer.
  const cup = (place: IAutoMovieVector3, pitch: number, roll: number = 0) => shifted(shifted(shifted(worldAt(place), undefined, turnedBy("x", pitch)), undefined, turnedBy("y", 180)), undefined, turnedBy("z", roll));
  const inside = onPart("scoop", "cup");
  const over: IAutoMovieVector3 = { x: 0.12, y: TOP + 0.2, z: 0.5 };
  const strokes = [
    comesTo(inside, cup({ x: -0.25, y: TOP + 0.44, z: 0.58 }, 60), 0.8), comesTo(inside, cup({ x: -0.25, y: TOP + 0.31, z: 0.62 }, 45), 0.4), comesTo(inside, cup({ x: -0.25, y: TOP + 0.48, z: 0.58 }, 0), 0.6),
    comesTo(inside, cup(over, 0), 0.8), comesTo(inside, cup(over, 0, 110), 0.5), comesTo(inside, cup(over, 0, 110), 0.5), comesTo(inside, cup(over, 0), 0.4),
  ] as const;
  const emptied: number = 0.3 + 0.7 + 0.15 + strokes.reduce((sum, { arrives }) => sum + (typeof arrives === "number" ? arrives : 0), 0) + 0.8 + 0.2 + 0.4;
  return serving("animal-care-scoop-and-serve", emptied, {
    things: () => [
      bowl(0.16),
      placeModel({ declaration: create({ location: here(), id: "sack", kind: "foodBag", bagWidth: 0.26, bagDepth: 0.2, bagHeight: 0.38, wallThickness: 0.001, fill: 0.34, mass: 0.1 }), at: { x: -0.25, y: TOP, z: 0.62 }, fixed: true }),
      placeModel({ declaration: create({ location: here(), id: "scoop", kind: "foodScoop", ...REFERENCE.foodScoop }), at: lies, facing: 180 }),
    ],
    does: () => [
      propAct.takes({
        id: "takes scoop", from: BEGIN, thing: "scoop", lies: bowlAt(lies), arrives: 0.7, holds: at("puts scoop/leaves"), stays: null,
        grip: barGrip.join("right", { on: shifted(onPart("scoop"), { y: cupDepth - handleThickness / 2, z: cupDiameter / 2 + handleLength / 2 }, turnedBy("y", 90)), radius: handleThickness / 2, hold: "firm" }),
        closes: { digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" },
      }),
      propAct.passes("scoops", at("takes scoop/lifts"), strokes),
      // The scoop comes up out of the food with its cup full.
      ...runsOut("sack", at("scoops/arrival1"), 0.3, 0.03),
      propAct.puts({ id: "puts scoop", from: at("scoops/end"), thing: "scoop", on: bowlAt(lies), arrives: 0.8, returns: null }),
      seen.moved(inside, "scoops/arrival0", "scoops/arrival1", { most: -0.12 }, AXES.up), seen.moved(inside, "scoops/arrival1", "scoops/arrival2", { least: 0.16 }, AXES.up),
      ...serves(0.16, emptied),
    ],
  });
}

function stoops(): IStagedCase {
  return bendCase("animal-care-pet-stoop", { lowers: 0.9, stays: STROKED, rises: 0.9, low: { ...bendCase.STOOP, chest: limbs.legs({ z: 0.22 }) } }, pets(0.42, at("set/stood")));
}

function crouches(): IStagedCase {
  return bendCase("animal-care-pet-crouch", { lowers: 0.9, stays: STROKED, rises: 0.9, low: bendCase.HALF }, pets(0.5, at("set/stood")));
}

function kneels(): IStagedCase {
  return knelt("animal-care-pet-kneel", "both", { ...pets(0.15), seconds: 0.9 + STROKED + 1.2 });
}

function sits(): IStagedCase {
  const { does, ...more } = pets(0.62);
  return seated(companyCase("animal-care-pet-seated", { seconds: 0.3 + 0.9 + STROKED + 1.2, ...more, does: () => does(BEGIN) }));
}

const STROKES: number = 3;
const ALONG: number = 1.1;
const OVER: number = 0.6;

/** Seconds from the first touch to the last one. */
const STROKED: number = STROKES * ALONG + (STROKES - 1) * OVER;

/** The palm goes from the withers to the loin with the coat, three times, and back over it. */
function pets(z: number, begins?: IAutoMovieInstantReference): Omit<goesOn.IMore, "seconds"> {
  const [withers, loin] = [-0.22, 0.22];
  return {
    things: () => [dog(0, z)],
    does: (from) => [
      propAct.shapes("eases", begins ?? from, "right", FINGERS.eased, 0.5, at(`strokes ${STROKES}/end`)),
      ...Array.from({ length: STROKES }, (_, index) => index + 1).flatMap((n) => [
        propAct.slides({
          id: `strokes ${n}`, from: n === 1 ? (begins ?? from) : at(`strokes ${n - 1}/end`), on: worldAt({ x: 0, y: BACK, z }), end: onPart("a", "rightPalm"),
          arrives: n === 1 ? 0.9 : OVER, points: [[withers, 0], [loin, 0, ALONG]],
        }),
        seen.moved("rightPalm", `strokes ${n}/contact`, `strokes ${n}/end`, { least: limbs.arm(0.69) }, AXES.left),
      ]),
      propAct.home(at(`strokes ${STROKES}/end`), "right", 0.9),
    ],
  };
}

/** Two fingers to and fro behind the root of an ear. */
function scratches(): IStagedCase {
  const [count, cycle, z] = [6, 0.3, 0.15];
  const spot = (behind: number, arrives: number) => propAct.comes(onPart("a", "rightMiddlePad"), shifted(onPart("dog", "rightEar"), { z: -behind }), arrives, propAct.nearly(70));
  return knelt("animal-care-scratch-ear", "both", {
    seconds: 0.8 + count * cycle + 1.1, things: () => [dog(0.2, z)],
    does: (from) => [
      propAct.shapes("curls", from, "right", FINGERS.cupped, 0.6, at("scratches/end")),
      propAct.passes("scratches", from, [spot(0.02, 0.8), ...Array.from({ length: count }).flatMap(() => [spot(0.045, cycle / 2), spot(0.02, cycle / 2)])]),
      propAct.home(at("scratches/end"), "right", 0.8),
      seen.moved("rightMiddlePad", "scratches/arrival0", "scratches/arrival1", { least: limbs.arm(0.035) }),
    ],
  });
}

function bowl(x: number): IPlacedModel {
  return placeModel({ declaration: create({ location: here(), id: "bowl", kind: "bowl", ...REFERENCE.bowl }), at: { x, y: TOP, z: 0.5 }, facing: 180 });
}

/** A husky that stands across before the person, its head to their right. */
function dog(x: number, z: number): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeDog.create({ location: here(), id: "dog", cohort: "pet", mass: AutoMovieArchetypeDog.REFERENCE.mass }), at: { x, y: 0, z }, facing: -90, fixed: true });
}

/** Metres from the ground to the back of that dog between the withers and the loin. */
const BACK: number = 0.562;
const BENCH = tableAt({ x: 0, y: TOP, z: 0.55 }, { x: 0.6, z: 0.2, kind: "workbench" });
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

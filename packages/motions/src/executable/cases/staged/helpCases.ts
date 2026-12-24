import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionTouch } from "../../../templates/interaction/touch/AutoMovieMotionTouch";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { laidOn } from "./laidOn";
import { limbs } from "./limbs";
import { palmsMeet } from "./palmsMeet";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { seatWay } from "./seatWay";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { standsStill } from "./standsStill";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";
import { withThings } from "./withThings";

/**
 * Somebody helps another one down on a seat or up from a seat or the floor, offers an arm, and pats
 * and rocks an infant.
 *
 * The person `a` is who sits, and `b` who helps. All places, degrees and seconds are chosen.
 */
export function helpCases(): readonly IStagedCase[] {
  return [sitsDown(), risesFromSeat(), risesFromFloor(), offers(), burped(), rocked()];
}

type IHolds = AutoMovieMotionGrappling.IClinch["holds"];

const HANGING = [0, 5] as const;

/** A helper who faces the person, holds them between two moments and leans back a little against the weight. */
function helped(name: string, shown: IStagedCase, { z, holds, from, arrives, lasts }: { readonly z: number; readonly holds: IHolds; readonly from: IAutoMovieInstantReference; readonly arrives: IAutoMovieInstantReference; readonly lasts: IAutoMovieInstantReference }): IStagedCase {
  const chest = onPart("b", "chest");
  return withThings(name, shown, (person) => [placePerson({ id: "b", person, at: { x: 0, y: 0, z }, facing: 180 })], () => [
    standsStill("b", here()),
    AutoMovieMotionGrappling.clinch({
      id: "helps", location: here(), from, holds, arrives, loads: 0.15, lasts, returns: [goesHome({ person: "b", side: "left" }), goesHome({ person: "b" })],
      stance: { ...UNSTATED, named: [{ frame: chest, in: held(chest, STAGE_START), place: { y: -0.05, z: -0.02 }, spread: { distance: 0.05, angle: 15 } }] },
    }),
  ]);
}

/** The helper keeps an elbow and the back until the seat bears the other one. */
function sitsDown(): IStagedCase {
  const sat = seatWay.before(setCase("sits", {
    positions: [
      { name: "steadied", arrives: 0.7, hips: {}, arms: HANGING }, { ...seatWay.lowering(), name: "lowers", arrives: 0.9 }, { ...seatWay.sitting(0.06), name: "seated", arrives: 0.7 },
      { ...seatWay.sitting(), name: "settled", arrives: 0.6 }, { ...seatWay.sitting(), name: "sits", arrives: 0.6 },
    ],
    contacts: [...seatWay.feet(), seatWay.bears({ from: "seated", to: null, sets: "lowers" })], balanced: [{ bodies: ["a"], from: "begin", to: "lowers" }],
  }));
  return helped("social-act-help-sit", sat, {
    z: 0.5, from: at(STAGE_START.id, 0.2), arrives: at("set/steadied"), lasts: at("set/settled"),
    holds: [{ grip: laidOn(["b", "rightPalm"], ["a", "leftElbow"], { tilt: 60 }), closes: graspOf({ person: "b", on: "a" }) }, { grip: laidOn(["b", "leftPalm"], ["a", "rightShoulderTop"], { tilt: 60 }), closes: null }],
  });
}

const CLASPED: IHolds = [{ grip: palmsMeet(onPart("b", "rightPalm"), onPart("a", "rightPalm"), "against", 35), closes: graspOf({ person: "b", on: "a" }) }];

/** One hand draws the sitter up over the feet. The other hand hangs. */
function risesFromSeat(): IStagedCase {
  const rose = seated(setCase("rises", {
    positions: [
      { name: "clasped", arrives: 0.7, hips: {}, chest: limbs.legs({ z: 0.108 }), arms: HANGING, hands: { right: {} } }, { ...seatWay.gathered(0.32), hands: { right: {} }, name: "seatOff", arrives: 0.6 },
      { ...seatWay.rising(), hands: { right: {} }, name: "halfway", arrives: 0.6 }, { ...seatWay.risen(), hands: { right: {} }, name: "standing", arrives: 0.6 }, { ...seatWay.risen(), name: "stands", arrives: 0.7 },
    ],
    contacts: [...seatWay.feet(), seatWay.bears({ from: "begin", to: "seatOff", sets: null })], balanced: [{ bodies: ["a"], from: "standing", to: null }],
  }));
  return helped("social-act-help-up-seat", rose, { z: 1.15, holds: CLASPED, from: at(STAGE_START.id, 0.2), arrives: at("set/clasped"), lasts: at("set/standing") });
}

/** From the seat on the ground over both feet and up. */
function risesFromFloor(): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  const pulled = { arms: HANGING, hands: { left: {}, right: {} } } as const;
  const rose = setCase("rises", {
    positions: [
      ...down.positions, { ...floorWay.sitting(), hips: limbs.legs({ y: -0.882, z: -0.409 }), chest: limbs.legs({ z: -0.301 }), name: "clasped", arrives: 0.8 }, { ...pulled, name: "gathered", arrives: 0.5, hips: limbs.legs({ y: -0.753, z: -0.323 }), chest: limbs.legs({ z: 0.022 }) },
      { ...pulled, name: "halfway", arrives: 0.6, hips: limbs.legs({ y: -0.376, z: -0.194 }), chest: limbs.legs({ z: 0.108 }) }, { ...pulled, name: "standing", arrives: 0.6, hips: {} }, { name: "stands", arrives: 0.7, hips: {}, arms: HANGING },
    ],
    contacts: [
      ...down.contacts, down.on("seat", "clasped"), ...["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((part) => down.on(part, null)),
    ],
    balanced: [...down.balanced, { bodies: ["a"], from: "standing", to: null }],
  });
  return helped("social-act-help-up-floor", rose, { z: 0.85, holds: CLASPED, from: at("set/seated"), arrives: at("set/clasped"), lasts: at("set/standing") });
}

/** The forearm lies before the body, the chest turns to the guest, and the head nods. */
function offers(): IStagedCase {
  return withThings("social-act-offer-arm", touchCase("offers", { touches: [{ arrives: 0.7, lasts: 1.2, ends: [["rightPalm", "abdomen", 60]], fingers: { right: FINGERS.eased } }], back: 0.6 }),
    (person) => [placePerson({ id: "b", person, at: { x: -0.5, y: 0, z: 0.87 }, facing: 180 })], () => [
      standsStill("b", here()), AutoMovieMotionReach.look({ id: "turns", location: here(), from: at(STAGE_START.id, 0.3), frame: onPart("a", "chest"), axis: AXES.ahead, toward: onPart("b", "chest"), within: 12, arrives: 0.7, lasts: 1.2 }),
      playRows("nods", 1.1, [[0, { "head.flexion": 0 }], [0.3, { "head.flexion": 8 }], [0.3, { "head.flexion": 0 }]]),
      promised("there is room for an arm", here(), at("touch0/contact"), { type: "distance", from: onPart("a", "rightElbow"), to: onPart("a", "rightRibs") }, { least: limbs.arm(0.138) }),
    ]);
}

/** The infant of the cases on the flat left hand, with its root at a place, and what else happens. */
function carried(name: string, seconds: number, lies: IAutoMovieFrameOffset, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(name, {
    seconds, things: () => [infant()],
    does: () => [
      inHand.pinched("infant", { side: "left", out: AXES.down, fingers: AXES.ahead, before: {} }), handShown({ side: "left", shape: "cupped", from: STAGE_START, arrives: 0.3, lasts: null }),
      AutoMovieMotionReach.bring({ ...comesTo(onPart("infant"), lies, 0.7), id: "lies", location: here(), from: at(STAGE_START.id, 0.2), stays: null, stance: UNSTATED }), ...does(),
    ],
  });
}

function infant(): IPlacedModel {
  return inHand.placed(placeModel({
    declaration: AutoMovieArchetypeInfant.create({ location: here(), id: "infant", length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1 }), at: { x: 0, y: 0, z: 0 },
  }));
}

/** Upright at the left shoulder with the face over it. The other hand pats the back four times. */
function burped(): IStagedCase {
  const [count, cycle] = [4, 0.5];
  const back = onPart("infant", "back");
  const palm = onPart("a", "rightPalm");
  return carried("social-act-burp", 0.2 + 0.7 + 0.1 + count * cycle + 0.6 + 0.3, shifted(worldAt({ x: 0.1, y: 1.06, z: 0.19 }), undefined, turnedBy("y", 180)), () => [
    AutoMovieMotionTouch.touch({
      id: "comes", location: here(), from: at(STAGE_START.id, 0.2), arrives: 0.7, lasts: 0.1, stance: UNSTATED,
      ends: [{ type: "rests", strokes: null, touch: { a: back, b: palm, hold: tilted(40) }, shape: null, returns: null }],
    }),
    AutoMovieMotionTouch.touch({
      id: "pats", location: here(), from: at("comes/leaves"), arrives: 0, lasts: 0, stance: UNSTATED,
      ends: [{
        type: "taps", shape: null, returns: goesHome({ arrives: 0.6 }),
        taps: { places: [{ end: palm, target: facing(shifted(back, { y: 0.04 })), hold: tilted(40), share: 0.5, sets: 1 }], touches: [{ a: back, b: palm, hold: tilted(40), from: 0.85, to: 1, sets: null }], period: { least: cycle, most: cycle }, count },
      }],
    }),
    promised("the mouth is over the shoulder", here(), at("comes/contact"), { type: "distance", from: onPart("a", "leftShoulderTop"), to: onPart("infant", "mouth") }, { most: limbs.metre(0.15) }),
  ]);
}

/** The infant lies across before the chest with the other hand at its neck, and both sway. */
function rocked(): IStagedCase {
  const [period, lasts] = [1.6, 3.2];
  // The body runs up to the left, and the face looks up and a little at who holds it.
  const lies = shifted(shifted(worldAt({ x: -0.1, y: 1.1, z: 0.27 }), undefined, turnedBy("z", -70)), undefined, turnedBy("y", -110));
  const nape = onPart("infant", "nape");
  const sideways: IAutoMovieVector3 = AXES.left;
  return carried("social-act-rock", 0.2 + 0.7 + lasts + 0.4, lies, () => [
    AutoMovieMotionReach.bring({ id: "cradles", location: here(), from: at(STAGE_START.id, 0.2), arrives: 0.7, stays: null, stance: UNSTATED, end: onPart("a", "rightPalm"), target: facing(nape), hold: ROUND }),
    AutoMovieMotionPosture.layOver({
      id: "sways", location: here(), from: at("lies/arrival"), lasts, ramp: 0.3, law: { type: "wave", period, sines: [{ amplitude: 0.04, phase: 0 }] },
      on: [onPart("infant"), onPart("a", "chest")].map((frame) => ({ type: "frame", frame, in: { type: "world" }, move: sideways })),
    }),
    promised("it sways", here(), at("sways/begin", period / 4), { type: "distance", from: held(nape, at("sways/begin")), to: nape, along: sideways }, { least: limbs.metre(0.02) }),
  ]);
}

const ROUND: IAutoMovieDirections = tilted(50);

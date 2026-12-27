import { AutoMovieArchetypePlatformBed } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { ZERO } from "../../../internal/statement/ZERO";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { GIVES } from "./GIVES";
import { inHand } from "./inHand";
import { knelt } from "./knelt";
import { liesOnBack } from "./liesOnBack";
import { limbs } from "./limbs";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { softThing } from "./softThing";
import { takesMatter } from "./takesMatter";
import type { sized } from "../../../internal/whole-body/sized";
import { foothold } from "../../../internal/whole-body/foothold";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { ON_FACE } from "./ON_FACE";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Somebody gets up out of a bed, and hands draw a blanket over a person who lies in it.
 *
 * The blanket is a cloth that lies over the legs. All sizes, degrees and seconds are chosen.
 */
export function bedCases(): readonly IStagedCase[] {
  return [wakes(), pullsUp(), covers()];
}

const HEIGHT: number = 0.39;
const SURFACE: IAutoMovieFrameReference = onPart("bed", "top");

/** A single bed 0.9 m wide, whose head end looks to `-Z` until it is turned. */
function bed(place: { readonly x: number; readonly y: number; readonly z: number }, facing: number = 0): IPlacedModel {
  return inHand.lying(AutoMovieArchetypePlatformBed.create({ location: here(), id: "bed", kind: "single", height: HEIGHT, mass: 40, thickness: 0.2, squeeze: GIVES.mattress }, 1), { at: place, facing, fixed: true });
}

/** The sleeper sits up while the legs go over the right edge, blinks there for a while, and stands up. */
function wakes(): IStagedCase {
  const groggy: playRows.IShown = { ...pair({ eyeSquint: 0.5 }), jawOpen: 0.3, "head.flexion": 12, "chest.flexion": 10 };
  const [middle, z] = [0.8, 0.1];
  const [edge, feet] = [middle - 0.33, middle - 0.75];
  const placed = (x: number, y: number, facing: number, chest: { readonly x: number; readonly y: number; readonly z: number }): Pick<setCase.IPosition, "hips" | "chest" | "feet" | "arms"> => {
    const hips: IAutoMovieMotionPlacing = { frame: onPart("a"), in: { type: "world" }, place: { x, y, z }, facing, spread: { distance: 0.04, angle: 15 } };
    return { hips: null, arms: HANGING, feet: [hips, floorWay.raised("chest", chest)] };
  };
  // The person faces the way out of the bed, to the right of who lay in it.
  const [sits, stands] = [placed(edge, HEIGHT + 0.11, -90, { x: edge, y: HEIGHT + 0.38, z }), placed(feet, 0.93, -90, { x: feet, y: 1.21, z })];
  const lain = (part: string, span: Pick<IContact, "from" | "to" | "sets">, hold: IAutoMovieDirections): IContact => ({ a: SURFACE, b: onPart("a", part), hold: { ...tilted(60), ...hold }, ...span });
  const kept = (moment: IAutoMovieInstantReference): IAutoMovieDirections => ({ x: { type: "kept", at: moment }, y: ZERO, z: { type: "kept", at: moment } });
  const shown: IStagedCase = setCase("bed-wake-and-rise", {
    beside: () => [bed({ x: middle, y: 0, z: 0 })],
    positions: [
      { ...placed(middle, HEIGHT + 0.11, 0, { x: middle, y: HEIGHT + 0.15, z: z - 0.27 }), name: "wakes", arrives: 0.4 }, { ...placed(middle - 0.12, HEIGHT + 0.11, -45, { x: middle - 0.06, y: HEIGHT + 0.32, z: z - 0.12 }), name: "turned", arrives: 0.8 },
      { ...sits, name: "sat", arrives: 0.8 }, { ...sits, name: "paused", arrives: 2.5 }, { ...placed(edge, HEIGHT + 0.11, -90, { x: edge - 0.3, y: HEIGHT + 0.33, z }), name: "seatOff", arrives: 0.9 },
      { ...placed(feet + 0.17, 0.72, -90, { x: feet - 0.05, y: 0.96, z }), name: "halfway", arrives: 0.6 }, { ...stands, name: "standing", arrives: 0.65 }, { ...stands, name: "stood", arrives: 2.5 },
    ],
    contacts: [
      ...["upperBack", "headBack", "leftHeel", "rightHeel"].map((part) => lain(part, { from: "begin", to: "wakes", sets: null }, kept(STAGE_START))),
      // The seat slides over the mattress to its edge.
      lain("seat", { from: "begin", to: "sat", sets: null }, { ...ON_FACE, turnY: OPEN }), lain("seat", { from: "sat", to: "seatOff", sets: null }, kept(at("set/sat"))),
      // Faced to the right, the left foot is toward the foot end.
      ...SIDES.map((side): IContact => ({ a: shifted(GROUND_TOP, { x: feet, z: z + (0.09 * outOf(side)) }, turnedBy("y", -90)), b: onPart("a", `${side}Sole`), hold: { ...foothold.HOLDS.Sole, turnY: OPEN }, from: "sat", to: null, sets: "turned" })),
    ],
    balanced: [{ bodies: ["a"], from: "standing", to: null }],
    also: [
      playRows.once("wakes", setCase.BEGIN, groggy, [2, 2.5, 2]), seen.moved("sternum", "set/begin", "set/sat", { least: limbs.leg(0.16) }, AXES.up), seen.moved(onPart("a"), "set/seatOff", "set/standing", { least: limbs.leg(0.38) }, AXES.up),
    ],
  });
  return {
    name: shown.name,
    stage: (person) => {
      const { bodies, ...stage } = shown.stage(person);
      const { body } = liesOnBack.placed({ id: "a", person, at: { x: middle, y: HEIGHT, z } });
      return { ...stage, bodies: bodies.map((one) => (one.id === "a" ? body : one)) };
    },
  };
}

/** A blanket over the legs of who lies in the bed. Its hem is at the hips, and from above the toes it has come to rest before the case begins. */
function blanket(): IAutoMovieStagingBody {
  const length: number = 1.2;
  return {
    ...softThing.cloth({ id: "blanket", width: 0.72, length, matter: "blanket", in: SURFACE, at: { x: 0, y: 0.3, z: 0.15 + length / 2 }, sites: { leftHem: [6, 0], rightHem: [2, 0] } }), settles: true,
  };
}

/** Both hands take the hem, draw it over the body and leave it there. Fingers and places are stated in the axes of the mattress. */
function draws(from: IAutoMovieInstantReference, hem: Readonly<Record<AutoMovieBodySide, IHeld>>): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => {
    const [id, { site, high, fingers }] = [`${side} draws`, hem[side]];
    const [taken, leaves] = [onPart("blanket", site), at(`${side} draws/arrival3`)];
    return [
      ...takesMatter({ id, side, site: taken, from, reaches: 0.5, closes: 0.1, fingers, places: [[shifted(SURFACE, high), 1.2], [shifted(SURFACE, high), 0.6]], until: leaves }), propAct.home(leaves, side, 0.6),
      seen.moved(taken, `${id}/arrival1`, `${id}/arrival2`, { least: 0.3 }),
    ];
  });
}
/** A place of the hem, where it goes, and the unit direction of the fingers there. */
interface IHeld {
  readonly site: "leftHem" | "rightHem";
  readonly high: sized.IShift;
  readonly fingers: IAutoMovieVector3;
}

/** From the hips to the breast of the own body. */
function pullsUp(): IStagedCase {
  const held = (side: AutoMovieBodySide, own: 1 | -1): IHeld => ({ site: `${side}Hem`, high: limbs.arms({ x: 0.31 * own, y: 0.45, z: -0.43 }), fingers: { x: -0.8 * own, y: 0, z: 0.6 } });
  return companyCase("bed-pull-blanket-self", {
    seconds: 3.4, persons: [], things: (person) => [bed(ORIGIN), liesOnBack.placed({ id: "a", person, at: { x: 0, y: HEIGHT, z: 0.1 } })], boxes: [blanket()],
    does: () => [liesOnBack.stays("a", SURFACE), ...draws(BEGIN, { left: held("left", 1), right: held("right", -1) })],
  });
}

/** On both knees beside the bed of somebody else, whose head lies to the right. */
function covers(): IStagedCase {
  // The near side of the mattress is its `+X`. The left hand of who kneels there reaches over to the far part of the hem.
  const held = (site: IHeld["site"], x: number): IHeld => ({ site, high: limbs.arms({ x, y: 0.47, z: -0.42 }, "b"), fingers: AXES.right });
  const middle = { x: 0, y: 0, z: 0.58 } as const;
  return knelt("bed-pull-blanket-cover", "both", {
    seconds: 3.4, things: (person) => [bed(middle, 90), liesOnBack.placed({ id: "b", person, at: { x: 0.1, y: HEIGHT, z: middle.z }, facing: 90 })], boxes: [blanket()],
    does: (from) => [liesOnBack.stays("b", SURFACE), ...draws(from, { left: held("rightHem", -0.31), right: held("leftHem", 0.31) })],
  });
}

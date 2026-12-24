import { AutoMovieArchetypeBed } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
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
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { inHand } from "./inHand";
import { knelt } from "./knelt";
import { liesOnBack } from "./liesOnBack";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Somebody gets up out of a bed, and hands draw a blanket over a person who lies in it.
 *
 * All sizes, degrees and seconds are chosen.
 *
 * @todo The blanket waits for cloth, so its hem is a pair of places that the hands go to.
 */
export function bedCases(): readonly IStagedCase[] {
  return [wakes(), pullsUp(), covers()];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const HEIGHT: number = 0.39;
const SURFACE: IAutoMovieFrameReference = onPart("bed", "surface");

/** A single bed 0.9 m wide, whose head end looks to `-Z` until it is turned. */
function bed(place: { readonly x: number; readonly y: number; readonly z: number }, facing: number = 0): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeBed.create({ location: here(), id: "bed", kind: "single", height: HEIGHT, mass: 40, thickness: 0.2 }, 1), { at: place, facing, fixed: true });
}

/** The sleeper sits up while the legs go over the right edge, blinks there for a while, and stands up. */
function wakes(): IStagedCase {
  const groggy: playRows.IShown = { ...pair({ eyeSquint: 0.5 }), jawOpen: 0.3, "head.flexion": 12, "chest.flexion": 10 };
  const [middle, z] = [0.8, 0.1];
  const [edge, feet] = [middle - 0.33, middle - 0.75];
  const placed = (x: number, y: number, facing: number, chest: { readonly x: number; readonly y: number; readonly z: number }): Pick<setCase.IPosition, "hips" | "chest" | "feet" | "arms"> => {
    const hips: IAutoMovieMotionPlacing = { frame: onPart("a"), in: { type: "world" }, place: { x, y, z }, facing, spread: { distance: 0.04, angle: 15 } };
    return { hips: null, arms: [0, 5], feet: [hips, floorWay.raised("chest", chest)] };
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
      lain("seat", { from: "begin", to: "sat", sets: null }, { x: OPEN, y: ZERO, z: OPEN, turnY: OPEN }), lain("seat", { from: "sat", to: "seatOff", sets: null }, kept(at("set/sat"))),
      // Faced to the right, the left foot is toward the foot end.
      ...SIDES.map((side): IContact => ({ a: shifted(onPart("ground", "top"), { x: feet, z: z + (side === "left" ? 0.09 : -0.09) }, turnedBy("y", -90)), b: onPart("a", `${side}Sole`), hold: tilted(20), from: "sat", to: null, sets: "turned" })),
    ],
    balanced: [{ bodies: ["a"], from: "standing", to: null }],
    also: [
      playRows("wakes", setCase.BEGIN, [[0, still(groggy)], [2, groggy], [2.5, groggy], [2, still(groggy)]]), seen.moved("sternum", "set/begin", "set/sat", { least: limbs.leg(0.16) }, seen.UP), seen.moved(onPart("a"), "set/seatOff", "set/standing", { least: limbs.leg(0.38) }, seen.UP),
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

/** Both hands take the hem between places on the mattress, draw it over and leave it there. Each place is that of the left and that of the right palm. */
function draws(from: IAutoMovieInstantReference, places: readonly [low: IHem, high: IHem]): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => {
    const [id, palm] = [`${side} draws`, onPart("a", `${side}Palm`)];
    const [low, high] = [places[0][side], places[1][side]];
    return [
      propAct.leads(id, from, palm, [[low, 0.6], [high, 1.2], [high, 0.6]], propAct.nearly(35)), propAct.shapes(`${side} pinches`, from, side, FINGERS.pinched, 0.6, at(`${id}/arrival2`)), propAct.home(at(`${id}/arrival2`), side, 0.6),
      seen.moved(palm, `${id}/arrival0`, `${id}/arrival1`, { least: limbs.arm(0.52) }),
    ];
  });
}
type IHem = Readonly<Record<AutoMovieHumanSide, IAutoMovieFrameReference>>;

/** From the hips to the breast of the own body. */
function pullsUp(): IStagedCase {
  const hem = (up: number, z: number): IHem => ({ left: outAt(limbs.arms({ x: 0.31, y: up, z }), AXES.down, { x: -0.7, y: 0, z: 0.5 }, SURFACE), right: outAt(limbs.arms({ x: -0.31, y: up, z }), AXES.down, { x: 0.7, y: 0, z: 0.5 }, SURFACE) });
  return companyCase("bed-pull-blanket-self", {
    seconds: 3.4, persons: [], things: (person) => [bed({ x: 0, y: 0, z: 0 }), liesOnBack.placed({ id: "a", person, at: { x: 0, y: HEIGHT, z: 0.1 } })],
    does: () => [liesOnBack.stays("a", SURFACE), ...draws(at(STAGE_START.id, 0.3), [hem(0.35, 0.26), hem(0.45, -0.43)])],
  });
}

/** On both knees beside the bed of somebody else, whose head lies to the right. */
function covers(): IStagedCase {
  // The near side of the mattress is its `+X`, and the fingers point across it.
  const hem = (up: number, z: number): IHem => ({ left: outAt(limbs.arms({ x: 0.35, y: up, z }, "b"), AXES.down, AXES.right, SURFACE), right: outAt(limbs.arms({ x: 0.63, y: up, z }, "b"), AXES.down, AXES.right, SURFACE) });
  const middle = { x: 0, y: 0, z: 0.58 } as const;
  return knelt("bed-pull-blanket-cover", "both", {
    seconds: 3.4, things: (person) => [bed(middle, 90), liesOnBack.placed({ id: "b", person, at: { x: 0.1, y: HEIGHT, z: middle.z }, facing: 90 })],
    does: (from) => [liesOnBack.stays("b", SURFACE), ...draws(from, [hem(0.42, 0.21), hem(0.47, -0.42)])],
  });
}

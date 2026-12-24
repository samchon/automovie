import { AutoMovieArchetypeBox, AutoMovieArchetypeDrinkware, AutoMovieArchetypePackingTools } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { upright } from "./upright";

/**
 * A carton on a low table is cut open and emptied, or folded shut and taped.
 *
 * All metres, degrees and seconds are chosen.
 *
 * The blade and the dispenser go along the seam. The tape lies flat on it behind the roller, as thin as the print of the carton.
 */
export function logisticsCases(): readonly IStagedCase[] {
  return [unpacks(), packs()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const { lying } = inHand;
const { nearly, steadies, worked } = propAct;

/** Height of the table, of the carton, and of its lid, and the middle of both ahead of the person. */
const TABLE: number = 0.72;
const HEIGHT: number = 0.2;
const LID: number = TABLE + HEIGHT;
const Z: number = 0.52;
/** Half the width of the carton. */
const HALF: number = 0.18;

const table = (): IAutoMovieStagingBody => tableAt({ x: 0, y: TABLE, z: 0.6 }, { x: 0.6, z: 0.3175 });
const onTable = ({ x, z }: Pick<IAutoMovieVector3, "x" | "z">): IAutoMovieFrameReference => tableAt.spot({ x, z: z - 0.6 });

/** A carton whose flaps are shut or turned open by some degrees. */
function carton(open: number): IPlacedModel {
  return lying(AutoMovieArchetypeBox.create({ location: here(), id: "box", width: 2 * HALF, height: HEIGHT, depth: 0.26, mass: 0.35, flaps: { board: 0.004, minorReach: 0.12 } }), {
    at: { x: 0, y: TABLE, z: Z }, fixed: true, values: Object.values(FLAPS).flatMap(({ left, right }) => [left, right]).map((of) => ({ of, value: open })),
  });
}

/** The flaps of each fold and the hand that turns each. */
const FLAPS = { majors: { left: "flapFront", right: "flapBack" }, minors: { left: "flapLeft", right: "flapRight" } } as const;
type IFold = keyof typeof FLAPS;

/** Both hands turn two flaps at once by their free edges. */
function folds(fold: IFold, from: IAutoMovieInstantReference, value: number): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => {
    const [flap, id] = [FLAPS[fold][side], `${side} ${fold}`];
    const edge = onPart("box", `${flap}Edge`);
    return [
      propAct.shapes(`${id} pinch`, from, side, FINGERS.pinched, 0.5, at(`${id}/end`)),
      // The pads follow the edge and turn less than the flap.
      propAct.drives({ id, from, join: worked(gripOf({ side, on: edge, hold: { turnX: { type: "open" }, turnY: tilt(40), turnZ: tilt(40) } })), joint: ["box", flap], arrives: 0.6, values: [[value, 0.8]], lasts: 0.1 }),
      seen.moved(edge, `${id}/contact`, `${id}/value0`, { least: 0.15 }),
    ];
  });
}

function tilt(degrees: number) {
  return { type: "bounded", least: -degrees, most: degrees } as const;
}

/** The blade goes along the seam, the flaps are turned out, and a mug comes out of the carton. */
function unpacks(): IStagedCase {
  const { REFERENCE, create } = AutoMovieArchetypePackingTools;
  const [rest, inside, out] = [{ x: -0.36, z: 0.42 }, { x: 0, z: Z }, { x: -0.42, z: 0.55 }];
  const tip = onPart("cutter", "tip");
  const slide = (id: string, from: IAutoMovieInstantReference, value: number, stays: IAutoMovieInstantReference | number) => propAct.drives({
    id, from, join: { a: onPart("cutter", "bladeSliderPad"), b: facing(onPart("a", "rightThumbPad")), hold: tilted(60) }, joint: ["cutter", "bladeSlider"], arrives: 0.15, values: [[value, 0.3]], lasts: stays,
  });
  // The blade leans back from the way that it goes.
  const blade = (x: number, up: number): IAutoMovieFrameReference => outAt({ x, y: LID + up, z: Z }, { x: 0.6, y: -0.8, z: 0 }, { x: -0.8, y: -0.6, z: 0 });
  return companyCase("logistics-unbox", {
    seconds: 13.2, boxes: [table()],
    things: () => [
      carton(0), lying(create({ location: here(), id: "cutter", kind: "boxCutter", ...REFERENCE.boxCutter }), { at: { ...rest, y: TABLE } }),
      lying(AutoMovieArchetypeDrinkware.create({ location: here(), id: "mug", kind: "mug", wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 }, 1), { at: { ...inside, y: TABLE + 0.004 } }),
    ],
    does: () => [
      propAct.takes({
        id: "takes cutter", from: BEGIN, thing: "cutter", grip: gripOf({ on: onPart("cutter", "grip"), fingers: AXES.ahead, before: { y: 0.018, z: 0.03 } }), lies: onTable(rest), arrives: 0.7, closes: { digits: ["Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("lays cutter/leaves"),
      }),
      propAct.leads("readies", at("takes cutter/end"), tip, [[blade(0.12, 0.12), 0.5], [blade(0.12, -0.006), 0.4]], nearly(20)), slide("opens blade", at("takes cutter/end"), 0.045, at("cuts/arrival0")), slide("shuts blade", at("cuts/arrival0"), 0, 0.05),
      propAct.leads("cuts", at("readies/arrival1"), tip, [[blade(-0.16, -0.006), 0.9]], nearly(20)), propAct.puts({ id: "lays cutter", from: at("cuts/arrival0"), thing: "cutter", on: onTable(rest), arrives: 0.7, returns: { arrives: 0.3 } }),
      ...steadies("steadies", "left", BEGIN, { a: shifted(onPart("box", "left"), { y: 0.002 }), b: facing(onPart("a", "leftPalm")), hold: nearly(30) }, 0.7, "cuts/end"),
      ...folds("majors", at("lays cutter/end"), 160), ...folds("minors", at("right majors/end"), 160), propAct.home(at("left minors/end"), "left", 0.5),
      propAct.takes({ id: "takes mug", from: at("right minors/end"), thing: "mug", grip: barGrip.join("right", { on: upright(shifted(onPart("mug"), { y: 0.06 })), radius: 0.042, hold: "firm" }), lies: shifted(onTable(inside), { y: 0.004 }), arrives: 0.7, clear: HEIGHT, closes: { digits: ["Thumb", "Index", "Middle", "Ring"], open: "rounded" }, holds: at("puts mug/leaves") }),
      propAct.puts({ id: "puts mug", from: at("takes mug/end"), thing: "mug", on: onTable(out), arrives: 0.9, clear: 0.05 }),
      seen.apart(tip, onPart("cutter", "grip"), ["cuts/begin", "cuts/arrival0"], { least: 0.14 }), seen.apart(tip, onPart("cutter", "grip"), "takes cutter/contact", { most: 0.13 }),
      seen.moved(tip, "cuts/begin", "cuts/arrival0", { most: -0.27 }, seen.LEFT), seen.apart(tip, "leftPalm", ["cuts/begin", "cuts/arrival0"], { least: 0.1 }), seen.apart(onPart("mug"), onTable(out), "puts mug/end", { most: 0.02 }),
    ],
  });
}

/** Radius of the roller that lays the tape, and a little more. */
const ROLLER: number = 0.0102;

/** The flaps are shut, tape is laid over the seam from one wall to the other, and the palm rubs it down. */
function packs(): IStagedCase {
  const { REFERENCE, create } = AutoMovieArchetypePackingTools;
  const rest = { x: -0.42, z: 0.45 } as const;
  const roller = onPart("dispenser", "roller");
  // The axle lies along the depth of the box, and the handle goes ahead of the roller.
  const rolls = (x: number, y: number, lead: IAutoMovieVector3): IAutoMovieFrameReference => outAt({ x, y, z: Z }, AXES.back, lead);
  /** Where the roller is, seconds, and degrees by which it has turned by then. */
  const laid: readonly (readonly [IAutoMovieFrameReference, number, number])[] = [
    [rolls(HALF + ROLLER, LID - 0.08, AXES.down), 0.9, 0], [rolls(HALF + ROLLER, LID, AXES.down), 0.4, -450], [rolls(HALF, LID + ROLLER, AXES.left), 0.3, -450], [rolls(-HALF, LID + ROLLER, AXES.left), 1, -2470],
    [rolls(-HALF - ROLLER, LID, AXES.up), 0.3, -2470], [rolls(-HALF - ROLLER, LID - 0.05, AXES.up), 0.3, -2750], [outAt({ x: -0.21, y: LID - 0.04, z: Z }, AXES.back, { x: 0.42, y: 0.9, z: 0 }), 0.2, -2750],
  ];
  const [first, ...others] = laid.map(([target, seconds]): propAct.IStop => [target, seconds]);
  const [turn, ...turns] = laid.map(([, when, value]) => ({ when, values: [{ of: "roller", value }] as const }));
  return companyCase("logistics-pack-and-tape", {
    seconds: 12, boxes: [table()], things: () => [carton(160), lying(create({ location: here(), id: "dispenser", kind: "packingTapeDispenser", ...REFERENCE.packingTapeDispenser }), { at: { ...rest, y: TABLE } })],
    does: () => [
      ...folds("minors", BEGIN, 0), ...folds("majors", at("right minors/end"), 0),
      propAct.takes({ id: "takes", from: at("right majors/end"), thing: "dispenser", grip: barGrip.join("right", { on: onPart("dispenser", "grip"), radius: 0.017, hold: "firm" }), lies: onTable(rest), arrives: 0.7, closes: { digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("puts/leaves") }),
      propAct.leads("lays", at("takes/end"), roller, [first!, ...others]), AutoMovieMotionPosture.play({ id: "unrolls", location: here(), from: at("takes/end"), body: "dispenser", pace: { type: "keyed" }, keys: [turn!, ...turns] }),
      propAct.puts({ id: "puts", from: at("lays/arrival6"), thing: "dispenser", on: onTable(rest), arrives: 0.7 }),
      ...steadies("steadies", "left", at("left majors/end"), { a: worldAt({ x: 0.06, y: LID, z: Z - 0.08 }), b: facing(onPart("a", "leftPalm")), hold: nearly(20) }, 0.6, "lays/arrival1").slice(0, 1),
      propAct.shapes("flat", at("lays/arrival6"), "left", FINGERS.flat, 0.4, at("smooths/end")),
      propAct.slides({ id: "smooths", from: at("lays/arrival6"), on: worldAt({ x: 0, y: LID, z: Z }), end: onPart("a", "leftPalm"), arrives: 0.5, tilt: 20, points: [[0.12, 0], [-0.12, 0, 0.8]] }), propAct.home(at("smooths/end"), "left", 0.5),
      seen.moved(roller, "lays/arrival2", "lays/arrival3", { most: -0.35 }, seen.LEFT), seen.moved(roller, "lays/arrival0", "lays/arrival1", { least: 0.075 }, seen.UP), seen.moved(roller, "lays/arrival4", "lays/arrival5", { most: -0.045 }, seen.UP),
      seen.moved("leftPalm", "smooths/contact", "smooths/end", { most: limbs.arm(-0.38) }, seen.LEFT),
    ],
  });
}

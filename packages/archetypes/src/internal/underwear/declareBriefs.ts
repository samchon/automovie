import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { BRIEFS_BACK_LEG } from "./BRIEFS_BACK_LEG";
import { briefsFigures } from "./briefsFigures";
import { briefsPoints } from "./briefsPoints";
import { underwearBlock } from "./underwearBlock";
import { underwearCut } from "./underwearCut";

type Face = "front" | "back";
type Side = "left" | "right";

const FACES: readonly Face[] = ["front", "back"];
const SIDES: readonly Side[] = ["left", "right"];

/**
 * Briefs of a front that reaches under the crotch and a back, each in two halves
 * from the centre line outward.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/umbra`: the pieces
 *   without its bulge and its pockets. It cuts each face in one and folds its draft
 *   along the centre line, so the centre seams stand where that fold lies.
 */
export function declareBriefs(
  location: IAutoMovieCompilerLocation | undefined,
  params: Underwear.IParams,
): IAutoMovieGarmentDeclaration {
  const { measures } = params;
  const { waistToHips, waistToSeat, crossSeam, crossSeamFront } = measures;
  const cut: Underwear.IBriefsCut = underwearCut(params, "briefs");
  const block: Underwear.IBriefsBlock = underwearBlock(params, "briefs");
  const { dip, back } = block;
  return {
    type: "garment",
    location,
    id: "briefs",
    name: "briefs",
    density: params.support.fabric.density,
    spacing: params.spacing,
    figures: [
      ...briefsFigures(measures, cut, block),
      // The cloth left at the side above the leg opening, and the least of it.
      {
        id: "sideCloth",
        value: {
          type: "product", values: [
            { type: "sum", values: [waistToSeat, { type: "product", values: [-1, waistToHips] }] },
            cut.rise,
            cut.height,
          ],
        },
      },
      {
        id: "leastCloth",
        value: { type: "product", values: ["measures.seat", block.least] },
      },
      // What the cross seam has behind the seat's level.
      {
        id: "behind",
        value: { type: "sum", values: [crossSeam, { type: "product", values: [-1, waistToSeat] }] },
      },
    ],
    pieces: SIDES.flatMap((side) => FACES.map((face) => piece(params, cut, side, face))),
    seams: [
      sewRuns("front.centre", "left.front", "right.front", ["centre"]),
      sewRuns("back.centre", "right.back", "left.back", ["centre"]),
      ...SIDES.flatMap((side) => {
        // The piece named first is the one its chart does not mirror.
        const [a, b]: readonly Face[] =
          side === "left" ? FACES : [...FACES].reverse();
        return ["side", "split"].map((run) => ({
          ...sewRuns(`${side}.${run}`, `${side}.${a}`, `${side}.${b}`, [run]),
          // Both faces find the same edge, each in its own chart.
          ease: "spread" as const,
        }));
      }),
    ],
    holds: [{ opening: "waist" }],
    limits: [
      ...garmentLimits("block.briefs", block, ["split", "reduction"], { reason: "a share is a finite number" }),
      ...garmentLimits("block.briefs", block, ["least"], { minimum: 0, reason: "cloth is left above the leg opening" }),
      ...FACES.flatMap((face) =>
        garmentLimits(`block.briefs.dip.${face}`, dip[face], ["fall", "shape"], { reason: "a share is a finite number" }),
      ),
      ...garmentLimits("block.briefs.front", block.front, ["side"], { reason: "a share is a finite number" }),
      ...garmentLimits("block.briefs.back", back, ["handle"], { reason: "a share is a finite number" }),
      ...garmentLimits("block.briefs.back", back, ["plain"], {
        above: 0,
        below: 1,
        reason: "the plain curve has its middle between its ends",
      }),
      ...garmentLimits("block.briefs.back.full", back.full, ["x", "y"], { reason: "a share is a finite number" }),
      ...garmentLimits("block.briefs.back.middle", back.middle, ["turn"], { reason: "a direction is a finite angle" }),
      ...garmentLimits("block.briefs.back.middle.handle", back.middle.handle, ["full", "plain"], { reason: "a share is a finite number" }),
      ...garmentLimits("cut.briefs", cut, ["width", "height", "gusset", "frontExposure"], {
        above: 0,
        reason: "a piece has a width and a height",
      }),
      {
        path: "cut.briefs.backExposure",
        value: cut.backExposure,
        minimum: 0,
        maximum: 0.5,
        reason: "the back leg lies between full coverage and the plain curve",
      },
      ...garmentLimits(
        "measures",
        measures,
        ["waist", "hips", "seat", "waistToHips", "crossSeamFront"],
        { above: 0, reason: "a measure is positive" },
      ),
      {
        path: "measures.waistToSeat",
        value: { at: 0, plus: { sideCloth: 1 } },
        minimum: "leastCloth",
        reason: "enough cloth is left at the side above the leg opening",
      },
      {
        path: "measures.crossSeamFront",
        value: crossSeamFront,
        above: waistToSeat,
        reason: "the crotch lies below the seat in front and behind",
      },
      {
        path: "measures.crossSeamFront",
        value: crossSeamFront,
        below: "behind",
        reason: "the crotch lies below the seat in front and behind",
      },
      {
        path: "allowance",
        value: params.allowance,
        minimum: 0,
        reason: "a cut line lies outside its stitch line",
      },
    ],
  };
}

/** One half of the front or the back. */
function piece(
  params: Underwear.IParams,
  cut: Underwear.IBriefsCut,
  side: Side,
  face: Face,
): IAutoMovieGarmentDeclaration.IPiece {
  const { segments, allowance } = params;
  const isFront: boolean = face === "front";
  const curve = { segments, allowance };
  const leg = { opening: `${side}.leg`, ...curve };
  return {
    id: `${side}.${face}`,
    grain: { x: 0, y: 1 },
    mirror: (side === "left") !== isFront,
    placement: {
      translation: {
        x: (side === "left" ? 1 : -1) * GARMENT_STAND.middle,
        y: 0,
        z: GARMENT_STAND.bottoms[face],
      },
      turn: { y: isFront ? 0 : 180 },
    },
    points: briefsPoints(face, cut, underwearBlock(params, "briefs")),
    // `front.mjs` 33-39, and `base.mjs` 341-345, 365-371 and 437-445.
    runs: [
      { id: "split", from: "centreSplit", allowance },
      { id: "leg.crotch", from: "split", along: BRIEFS_BACK_LEG[face], ...leg },
      isFront
        ? {
            id: "leg",
            from: "gusset",
            bend: ["gussetFront", "legHandle"],
            ...leg,
          }
        : {
            id: "leg",
            from: "middle",
            bend: ["middleOut", "backLegHandle"],
            ...leg,
          },
      { id: "side", from: isFront ? "leg" : "backLeg", allowance },
      {
        id: "waist",
        from: isFront ? "waist" : "backWaist",
        bend: ["waistHandle", "centreHandle"],
        opening: "waist",
        ...curve,
      },
      { id: "centre", from: "centre", allowance },
    ],
  };
}

import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { BRIEFS_BACK_LEG } from "./BRIEFS_BACK_LEG";
import type { IUnderwearPanels } from "./IUnderwearPanels";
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
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the pieces of Umbra
 *   without its bulge and its pockets. It cuts each face in one and folds its draft along the
 *   centre line, so the centre seams stand where that fold lies
 */
export function declareBriefs(
  params: AutoMovieArchetypeUnderwear.IBlockDraft,
): IUnderwearPanels {
  const { measures } = params;
  const { waistToHips, waistToSeat, crossSeam, crossSeamFront } = measures;
  const cut: AutoMovieArchetypeUnderwear.IBriefsCut = underwearCut(params, "briefs");
  const block: AutoMovieArchetypeUnderwear.IBriefsBlock = underwearBlock(params, "briefs");
  const { back } = block;
  return {
    figures: [
      ...briefsFigures(measures, cut, block),
      // The support follows the wearer's rise. Height ease shortens the
      // cloth, not the distance from the anatomical waist to the opening.
      {
        id: "rimDepth",
        value: { type: "sum", values: [
          { type: "product", values: [waistToHips, cut.rise] },
          { type: "product", values: [waistToSeat, garmentDifference(1, cut.rise)] },
        ] },
      },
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
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "front.centre", a: "left.front", b: "right.front", runs: ["centre"] }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "back.centre", a: "right.back", b: "left.back", runs: ["centre"] }).seams!,
      ...SIDES.flatMap((side) => {
        // The piece named first is the one its chart does not mirror.
        const [a, b]: readonly Face[] =
          side === "left" ? FACES : [...FACES].reverse();
        return ["side", "split"].flatMap((run) =>
          // Both faces find the same edge, each in its own chart.
          AutoMovieArchetypeGarmentSeam.sew({
            id: `${side}.${run}`,
            a: `${side}.${a}`,
            b: `${side}.${b}`,
            runs: [run],
            ease: "spread",
          }).seams!,
        );
      }),
    ],
    holds: [{ opening: "waist", level: { at: 0, plus: { rimDepth: -1 } } }],
    limits: [
      ...garmentLimits("block.briefs", block, ["least"], { minimum: 0, reason: "cloth is left above the leg opening" }),
      ...garmentLimits("block.briefs.back", back, ["plain"], {
        above: 0,
        below: 1,
        reason: "the plain curve has its middle between its ends",
      }),
      ...garmentLimits("cut.briefs", cut, ["width", "height", "gusset", "frontExposure"], {
        above: 0,
        reason: "a piece has a width and a height",
      }),
      {
        path: "cut.briefs.rise",
        value: cut.rise,
        minimum: 0,
        maximum: 1,
        reason: "the waistband lies between seat and hip",
      },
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
  params: AutoMovieArchetypeUnderwear.IBlockDraft,
  cut: AutoMovieArchetypeUnderwear.IBriefsCut,
  side: Side,
  face: Face,
): IAutoMovieGarmentDeclaration.IPiece {
  const { segments, allowance } = params;
  const isFront: boolean = face === "front";
  const parallel: boolean = params.fit === "close";
  // The support holds the whole rim at one level. Squaring a close waist
  // to a flared side would take length out of the measured cross seam.
  const levelWaist: boolean = parallel && params.block?.briefs?.dip === undefined;
  const around: string | undefined = params.rings?.[`${side}Leg`];
  const curve = { segments, allowance };
  const leg = { opening: `${side}.leg`, ...curve };
  return {
    id: `${side}.${face}`,
    grain: { x: 0, y: 1 },
    mirror: (side === "left") !== isFront,
    placement: {
      ...(around !== undefined && { around }),
      translation: {
        x: side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle,
        // Keep the laid split and free leg edge at their original waist-relative heights.
        y: { at: 0, plus: { rimDepth: 1 } },
        z: GARMENT_STAND.bottoms[face],
      },
      turn: { y: isFront ? 0 : 180 },
    },
    points: briefsPoints(face, cut, underwearBlock(params, "briefs"), parallel, levelWaist),
    runs: [
      { id: "split", from: "centreSplit", allowance },
      parallel
        ? isFront
          ? { id: "leg.crotch", from: "split", opening: leg.opening, allowance }
          : { id: "leg.crotch", from: "split", bend: ["gussetBack", "middleIn"], ...leg }
        : { id: "leg.crotch", from: "split", along: BRIEFS_BACK_LEG[face], ...leg },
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
        ...(!levelWaist && { bend: ["waistHandle", "centreHandle"] as const }),
        opening: "waist",
        ...curve,
      },
      { id: "centre", from: "centre", allowance },
    ],
  };
}

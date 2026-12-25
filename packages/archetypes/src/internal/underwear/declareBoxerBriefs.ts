import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionGirth } from "../garment-pattern/sectionGirth";
import { sewRuns } from "../garment-pattern/sewRuns";
import { sewMirrored } from "./sewMirrored";
import { share } from "./share";
import { underwearBlock } from "./underwearBlock";
import { underwearCut } from "./underwearCut";

type Piece = IAutoMovieGarmentDeclaration.IPiece;
type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

const SIDES = ["left", "right"] as const;

/**
 * Boxer briefs of a front, a back, and a side and an inset on each leg, with the
 * hips at `Y = 0`.
 *
 * The front and the back lie in two halves along their centre line.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/bruce`: the pieces,
 *   by the files that the steps name, with its `bulge` at 0, the least it offers.
 */
export function declareBoxerBriefs(
  location: IAutoMovieCompilerLocation | undefined,
  params: Underwear.IParams,
): IAutoMovieGarmentDeclaration {
  const { measures } = params;
  const cut: Underwear.IBoxerBriefsCut = underwearCut(params, "boxerBriefs");
  const block: Underwear.IBoxerBriefsBlock = underwearBlock(params, "boxerBriefs");
  return {
    type: "garment",
    location,
    id: "boxerBriefs",
    name: "boxerBriefs",
    density: params.support.fabric.density,
    spacing: params.spacing,
    figures: figures(measures, cut, block),
    pieces: SIDES.flatMap((side) => pieces(params, cut, block, side)),
    // The source meets two circles for both leg corners (`back.mjs` 33-40,
    // `side.mjs` 35-43) and steps the front's tusk until it fits the inset
    // (`front.mjs` 67-104).
    unknowns: [
      { id: "back.turn", above: -90, below: 90 },
      { id: "side.turn", above: -90, below: 90 },
      // The seam is shorter than both sides of the corner it rounds.
      { id: "inset.tip", from: "gusset", below: "tipMost" },
      { id: "front.tusk", above: "tuskLeast", below: "tuskMost" },
    ],
    solve: [
      fit("back.turn", "left.back", "hem", "legBack"),
      fit("side.turn", "left.side", "hem", "legSide"),
      fit("inset.tip", "left.inset", "gusset", {
        runs: [{ piece: "left.back", run: "crotch" }],
        plus: "tipShort",
      }),
      fit("front.tusk", "left.front", "inset", {
        runs: [{ piece: "left.inset", run: "front" }],
      }),
    ],
    seams: [
      sewRuns("front.centre", "left.front", "right.front", ["centre"]),
      sewRuns("back.centre", "right.back", "left.back", ["centre"]),
      ...SIDES.flatMap((side) => {
        const back = `${side}.back`;
        const flank = `${side}.side`;
        const front = `${side}.front`;
        const inset = `${side}.inset`;
        return [
          sewMirrored(`${side}.sideBack`, side, [back, "side"], [[flank, "back"]]),
          sewMirrored(
            `${side}.sideFront`,
            side,
            [flank, "front"],
            [
              [inset, "side"],
              [front, "side"],
            ],
          ),
          sewMirrored(`${side}.inset`, side, [inset, "front"], [[front, "inset"]]),
          sewMirrored(
            `${side}.crotch`,
            side,
            [back, "crotch"],
            [
              [front, "tusk"],
              [inset, "gusset"],
            ],
          ),
        ];
      }),
    ],
    // The waistband sits one rise above the hips. Held at the anatomical waist,
    // it would pull the gusset up through the wearer.
    holds: [
      {
        opening: "waist",
        level: of({ "measures.waistToUpperLeg": cut.rise, hipLevel: 1 + cut.rise }),
      },
    ],
    limits: [
      ...garmentLimits("block.boxerBriefs", block, ["tusk", "inset"], {
        above: 0,
        below: 1,
        reason: "the front and the inset share the seam and the height",
      }),
      ...garmentLimits("block.boxerBriefs.lift", block.lift, ["centre", "side", "front"], { reason: "a share is a finite number" }),
      ...garmentLimits("block.boxerBriefs.hips", block.hips, ["front", "back"], { above: 0, reason: "a piece has a width" }),
      { path: "block.boxerBriefs.hips", value: block.hips.front + block.hips.back, below: 1, reason: "both sides take the rest of the hips" },
      ...garmentLimits("block.boxerBriefs.leg", block.leg, ["inset", "back"], { above: 0, reason: "a piece has a width" }),
      { path: "block.boxerBriefs.leg", value: block.leg.inset + block.leg.back, below: 1, reason: "the side takes the rest of the leg" },
      ...garmentLimits("block.boxerBriefs.curve", block.curve, ["front", "top", "tip", "slant"], { reason: "a share is a finite number" }),
      ...garmentLimits("cut.boxerBriefs", cut, ["hips", "leg", "gusset"], {
        above: 0,
        reason: "a piece has a width",
      }),
      ...garmentLimits("cut.boxerBriefs", cut, ["rise", "flare"], {
        minimum: 0,
        reason: "the waistband lies on or above the hips, and the front does not narrow",
      }),
      ...garmentLimits(
        "measures",
        measures,
        ["hips", "seat", "upperLeg", "waistToHips"],
        { above: 0, reason: "a measure is positive" },
      ),
      {
        path: "measures.waistToUpperLeg",
        value: of({ hipLevel: 1 }, measures.waistToUpperLeg),
        above: 0,
        reason: "the thigh begins below the hips",
      },
      ...(cut.height !== "thigh" ? [{
        path: "measures.crossSeam",
        value: of({ height: 1 }),
        above: 0,
        reason: "the cross seam extends below the hips",
      }] : []),
      {
        path: "allowance",
        value: params.allowance,
        minimum: 0,
        reason: "a cut line lies outside its stitch line",
      },
    ],
  };
}

/** One figure is sought until a run of the left leg has its length. */
function fit(
  unknown: string,
  piece: string,
  run: string,
  equals: IAutoMovieGarmentDeclaration.ILength["equals"],
): IAutoMovieGarmentDeclaration.IFitting {
  return { unknowns: [unknown], lengths: [{ runs: [{ piece, run }], equals }] };
}

/** A sum of shares of declared figures and unknowns, on a fixed part. */
function of(
  plus: Readonly<Record<string, number>>,
  at: number = 0,
): Coordinate {
  return { at, plus };
}

/** The shared figures of `init.mjs` 10-51 and the fitting's ranges. */
function figures(
  measures: Underwear.IMeasures,
  cut: Underwear.IBoxerBriefsCut,
  block: Underwear.IBoxerBriefsBlock,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { leg, inset, tusk } = block;
  return [
    { id: "measures.hips", value: sectionGirth(measures.hips) },
    { id: "measures.seat", value: sectionGirth(measures.seat) },
    { id: "measures.upperLeg", value: measures.upperLeg },
    { id: "measures.waistToUpperLeg", value: measures.waistToUpperLeg },
    {
      id: "hipLevel",
      value: { type: "product", values: [-1, measures.waistToHips] },
    },
    {
      id: "height",
      value: cut.height !== "thigh"
        ? {
            type: "product",
            values: [
              // Divide the waist-to-waist tape between the two rises.
              // A vertical thigh level omits the turn under the seat.
              { type: "sum", values: [measures.crossSeam / 2, "hipLevel"] },
              cut.height,
            ],
          }
        : {
            type: "sum", values: [
              measures.waistToUpperLeg,
              "hipLevel",
            ],
          },
    },
    {
      id: "gusset",
      value: { type: "product", values: ["measures.hips", cut.gusset] },
    },
    // The tube goes round the hips and the seat below them, so the greater of both,
    // the least of their negatives, sets its width.
    {
      id: "slimmest",
      value: {
        type: "least",
        values: [
          { type: "product", values: [-1, "measures.hips"] },
          { type: "product", values: [-1, "measures.seat"] },
        ],
      },
    },
    // The girths the pieces share out.
    { id: "girth", value: { type: "product", values: [-1, "slimmest", cut.hips] } },
    { id: "thigh", value: { type: "product", values: ["measures.upperLeg", cut.leg] } },
    { id: "legBack", value: { type: "product", values: ["thigh", leg.back] } },
    { id: "legSide", value: { type: "product", values: ["thigh", 1 - leg.inset - leg.back] } },
    {
      id: "tipMost",
      value: { type: "product", values: ["gusset", 1 + cut.hips / 2] },
    },
    { id: "tipShort", value: { type: "product", values: [-1, "gusset", tusk] } },
    { id: "tuskLeast", value: { type: "product", values: [-1, "height"] } },
    { id: "tuskMost", value: { type: "product", values: ["height", (1 + cut.rise) * inset] } },
  ];
}

/** The four pieces of one side, drawn as the right leg wears them. */
function pieces(
  params: Underwear.IParams,
  cut: Underwear.IBoxerBriefsCut,
  block: Underwear.IBoxerBriefsBlock,
  side: "left" | "right",
): Piece[] {
  const { segments, allowance } = params;
  const { lift, curve, hips, leg, inset } = block;
  const { rise } = cut;
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const isLeft: boolean = side === "left";
  // Shares of the figures. Half of a piece that lies across the centre line.
  const front: number = hips.front / 2;
  const back: number = hips.back / 2;
  // Each side takes half of what the front and the back leave of the hips.
  const flank: number = (1 - (hips.front + hips.back)) / 2;
  // `front.mjs` 45-46: the split stands below the top by the inset's rest of the
  // whole height, and the front flares over that rest.
  const split: Coordinate = of({ height: rise - (1 + rise) * (1 - inset) });
  const flare: number = (1 + rise) * (1 - inset) * cut.flare;
  // `front.mjs` 53-57.
  const tusk: number = cut.hips * block.tusk;
  const halfGusset: Coordinate = of({ gusset: cut.hips / 2 });
  const long: Coordinate = of({ height: 1 + rise });
  const top: Coordinate = of({ height: rise });
  const foot: Coordinate = of({ height: -1 });
  const raised: Coordinate = of({ height: -1, "front.tusk": 1 });
  const lifted = (share: number): Coordinate => of({ height: rise + share });
  const shared = { grain: { x: 0, y: 1 } };
  const bent = { segments, allowance };
  const hem = { id: "hem", opening: `${side}.leg`, ...bent };
  const waist = { id: "waist", opening: "waist", ...bent };
  // The pieces stand about the held waistband. Keep them at their hip level.
  const level: Coordinate = of({ height: -rise });
  return [
    {
      ...shared,
      id: `${side}.back`,
      mirror: isLeft,
      placement: {
        translation: {
          x: out * GARMENT_STAND.middle,
          y: level,
          z: GARMENT_STAND.bottoms.back,
        },
        turn: { y: 180 },
      },
      points: [
        // `back.mjs` 33-40.
        {
          type: "shift",
          id: "leg",
          from: { x: of({ girth: back }), y: top },
          degrees: of({ "back.turn": 1 }, -90),
          length: long,
        },
        // `back.mjs` 54-57.
        {
          type: "point",
          id: "side",
          x: of({ girth: back }),
          y: lifted(lift.side),
        },
      ],
      // `back.mjs` 59-67.
      runs: [
        {
          id: "crotch",
          from: { x: 0, y: foot },
          bend: [
            { x: halfGusset, y: foot },
            { x: halfGusset, y: of({ height: -1, gusset: -1 }) },
          ],
          ...bent,
        },
        {
          ...hem,
          from: { x: halfGusset, y: of({ height: -1, gusset: -1 }) },
        },
        { id: "side", from: "leg", allowance },
        {
          ...waist,
          from: "side",
          bend: [
            "side",
            { x: of({ girth: back / 2 }), y: lifted(lift.centre) },
          ],
        },
        { id: "centre", from: { x: 0, y: lifted(lift.centre) }, allowance },
      ],
    },
    {
      ...shared,
      id: `${side}.side`,
      mirror: isLeft,
      // Flat beside the front, its front edge inward.
      placement: {
        pivot: { x: of({ girth: flank }), y: 0 },
        translation: {
          x: of(
            { girth: out * front, height: out * flare },
            out * GARMENT_STAND.cuff,
          ),
          y: level,
          z: GARMENT_STAND.bottoms.front,
        },
      },
      points: [
        // `side.mjs` 35-43.
        {
          type: "shift",
          id: "leg",
          from: { x: 0, y: top },
          degrees: of({ "side.turn": 1 }, -90),
          length: long,
        },
      ],
      // `side.mjs` 55-65.
      runs: [
        { ...hem, from: "leg" },
        { id: "front", from: { x: of({ girth: flank }), y: foot }, allowance },
        {
          ...waist,
          from: { x: of({ girth: flank }), y: lifted(lift.front) },
        },
        { id: "back", from: { x: 0, y: lifted(lift.side) }, allowance },
      ],
    },
    {
      ...shared,
      id: `${side}.front`,
      mirror: !isLeft,
      placement: {
        translation: {
          x: out * GARMENT_STAND.middle,
          y: level,
          z: GARMENT_STAND.bottoms.front,
        },
      },
      // `front.mjs` 167-175, its raised side from 139-143.
      runs: [
        { id: "tusk", from: { x: 0, y: raised }, allowance },
        {
          id: "inset",
          from: { x: of({ gusset: tusk }), y: raised },
          bend: [
            {
              x: of({ gusset: tusk }),
              y: of({ height: -1, "front.tusk": 1, gusset: curve.front }),
            },
            {
              x: of({ girth: front, height: flare, gusset: -curve.front }),
              y: split,
            },
          ],
          ...bent,
        },
        {
          id: "side",
          from: { x: of({ girth: front, height: flare }), y: split },
          allowance,
        },
        {
          ...waist,
          from: { x: of({ girth: front }), y: lifted(lift.front) },
          bend: [
            { x: of({ girth: front }), y: lifted(lift.front) },
            { x: of({ girth: front / 2 }), y: top },
          ],
        },
        { id: "centre", from: { x: 0, y: top }, allowance },
      ],
    },
    {
      ...shared,
      id: `${side}.inset`,
      mirror: isLeft,
      // Flat before the front, its point beside the front's.
      placement: {
        pivot: { x: share("x", { x: 0, y: 0 }, "tip", 1), y: 0 },
        translation: {
          x: of({ gusset: out * tusk }, out * GARMENT_STAND.middle),
          y: level,
          z: GARMENT_STAND.bottoms.front + GARMENT_STAND.cuff,
        },
      },
      points: [
        // `inset.mjs` 23-33.
        {
          type: "toward",
          id: "tip",
          from: { x: of({ thigh: leg.inset }), y: foot },
          to: {
            x: of({ thigh: leg.inset * curve.slant }),
            y: of({ height: -1, gusset: 1 }),
          },
          length: of({ "inset.tip": 1 }),
        },
        {
          type: "toward",
          id: "tipAim",
          from: "tip",
          to: { x: of({ thigh: leg.inset }), y: foot },
          length: of({ gusset: curve.tip }),
        },
        {
          type: "rotate",
          id: "tipHandle",
          point: "tipAim",
          about: "tip",
          degrees: -90,
        },
      ],
      // `inset.mjs` 41-49.
      runs: [
        { ...hem, from: { x: 0, y: foot } },
        { id: "gusset", from: { x: of({ thigh: leg.inset }), y: foot }, allowance },
        {
          id: "front",
          from: "tip",
          bend: ["tipHandle", { x: of({ gusset: curve.top }), y: split }],
          ...bent,
        },
        { id: "side", from: { x: 0, y: split }, allowance },
      ],
    },
  ];
}

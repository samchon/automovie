import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../garment/AutoMovieArchetypeUnderwear";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { BRUCE_BLOCK } from "./BRUCE_BLOCK";
import { sewMirrored } from "./sewMirrored";
import { share } from "./share";

type Piece = IAutoMovieGarmentDeclaration.IPiece;

const SIDES = ["left", "right"] as const;

/**
 * Boxer briefs of a front, a back, and a side and an inset on each leg, with the
 * hips at `Y = 0`.
 *
 * They follow FreeSewing's `designs/bruce` of freesewing/freesewing `8a8de5a271`
 * (MIT), whose files the steps name, with its `bulge` at 0, the least it offers.
 * The front and the back lie here in two halves along their centre line.
 */
export function declareBoxerBriefs(
  params: Underwear.IParams,
): IAutoMovieGarmentDeclaration {
  const { measures } = params;
  const { height, gusset, leg } = sizes(measures);
  return {
    name: "boxerBriefs",
    density: params.support.fabric.density,
    spacing: params.spacing,
    pieces: SIDES.flatMap((side) => pieces(params, side)),
    // The source meets two circles for both leg corners (`back.mjs` 33-40,
    // `side.mjs` 35-43) and steps the front's tusk until it fits the inset
    // (`front.mjs` 67-104).
    unknowns: [
      { id: "back.turn", above: -90, below: 90 },
      { id: "side.turn", above: -90, below: 90 },
      // The seam is shorter than both sides of the corner it rounds.
      {
        id: "inset.tip",
        from: gusset,
        below: gusset * (1 + BRUCE_BLOCK.scale.hips / 2),
      },
      {
        id: "front.tusk",
        above: -height,
        below: height * (1 + BRUCE_BLOCK.rise) * BRUCE_BLOCK.inset,
      },
    ],
    solve: [
      fit("back.turn", "left.back", "hem", leg.back),
      fit("side.turn", "left.side", "hem", leg.side),
      fit("inset.tip", "left.inset", "gusset", {
        runs: [{ piece: "left.back", run: "crotch" }],
        plus: -gusset * BRUCE_BLOCK.tusk,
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
    holds: [{ opening: "waist" }],
    limits: [
      ...garmentLimits(
        "measures",
        measures,
        ["hips", "upperLeg", "waistToHips"],
        { above: 0, reason: "a measure is positive" },
      ),
      {
        path: "measures.waistToUpperLeg",
        value: height,
        above: 0,
        reason: "the thigh begins below the hips",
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

/** One figure is sought until a run of the left leg has its length. */
function fit(
  unknown: string,
  piece: string,
  run: string,
  equals: IAutoMovieGarmentDeclaration.ILength["equals"],
): IAutoMovieGarmentDeclaration.IFitting {
  return { unknowns: [unknown], lengths: [{ runs: [{ piece, run }], equals }] };
}

/** The shared figures of `init.mjs` 10-51. */
function sizes(measures: Underwear.IMeasures) {
  const { scale, hips, leg } = BRUCE_BLOCK;
  const girth: number = measures.hips * scale.hips;
  const thigh: number = measures.upperLeg * scale.leg;
  return {
    height: measures.waistToUpperLeg - measures.waistToHips,
    gusset: measures.hips * BRUCE_BLOCK.gusset,
    hips: {
      // Half of a piece that lies across the centre line.
      front: (girth * hips.front) / 2,
      back: (girth * hips.back) / 2,
      side: girth * hips.side,
    },
    leg: {
      inset: thigh * leg.inset,
      back: thigh * leg.back,
      side: thigh * leg.side,
    },
  };
}

/** The four pieces of one side, drawn as the right leg wears them. */
function pieces(params: Underwear.IParams, side: "left" | "right"): Piece[] {
  const { segments, allowance, measures } = params;
  const { height, gusset, hips, leg } = sizes(measures);
  const { scale, rise, lift, curve } = BRUCE_BLOCK;
  const out: number = side === "left" ? 1 : -1;
  const isLeft: boolean = side === "left";
  const long: number = height * (1 + rise);
  const top: number = height * rise;
  const foot: number = -height;
  const halfGusset: number = (gusset * scale.hips) / 2;
  // `front.mjs` 45-46.
  const split: number = top - long * (1 - BRUCE_BLOCK.inset);
  const flare: number =
    hips.front + long * (1 - BRUCE_BLOCK.inset) * BRUCE_BLOCK.flare;
  // `front.mjs` 53-57.
  const tusk: number = gusset * scale.hips * BRUCE_BLOCK.tusk;
  const raised = { at: foot, plus: { "front.tusk": 1 } };
  const shared = { grain: { x: 0, y: 1 } };
  const bent = { segments, allowance };
  const hem = { id: "hem", opening: `${side}.leg`, ...bent };
  const waist = { id: "waist", opening: "waist", ...bent };
  const level: number = -measures.waistToHips;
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
          from: { x: hips.back, y: top },
          degrees: { at: -90, plus: { "back.turn": 1 } },
          length: long,
        },
        // `back.mjs` 54-57.
        {
          type: "point",
          id: "side",
          x: hips.back,
          y: top + height * lift.side,
        },
      ],
      // `back.mjs` 59-67.
      runs: [
        {
          id: "crotch",
          from: { x: 0, y: foot },
          bend: [
            { x: halfGusset, y: foot },
            { x: halfGusset, y: foot - gusset },
          ],
          ...bent,
        },
        { ...hem, from: { x: halfGusset, y: foot - gusset } },
        { id: "side", from: "leg", allowance },
        {
          ...waist,
          from: "side",
          bend: ["side", { x: hips.back / 2, y: top + height * lift.centre }],
        },
        {
          id: "centre",
          from: { x: 0, y: top + height * lift.centre },
          allowance,
        },
      ],
    },
    {
      ...shared,
      id: `${side}.side`,
      mirror: isLeft,
      // Flat beside the front, its front edge inward.
      placement: {
        pivot: { x: hips.side, y: 0 },
        translation: {
          x: out * (flare + GARMENT_STAND.cuff),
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
          degrees: { at: -90, plus: { "side.turn": 1 } },
          length: long,
        },
      ],
      // `side.mjs` 55-65.
      runs: [
        { ...hem, from: "leg" },
        { id: "front", from: { x: hips.side, y: foot }, allowance },
        {
          ...waist,
          from: { x: hips.side, y: top + height * lift.front },
        },
        { id: "back", from: { x: 0, y: top + height * lift.side }, allowance },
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
          from: { x: tusk, y: raised },
          bend: [
            { x: tusk, y: { ...raised, at: foot + gusset * curve.front } },
            { x: flare - gusset * curve.front, y: split },
          ],
          ...bent,
        },
        { id: "side", from: { x: flare, y: split }, allowance },
        {
          ...waist,
          from: { x: hips.front, y: top + height * lift.front },
          bend: [
            { x: hips.front, y: top + height * lift.front },
            { x: hips.front / 2, y: top },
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
          x: out * (GARMENT_STAND.middle + tusk),
          y: level,
          z: GARMENT_STAND.bottoms.front + GARMENT_STAND.cuff,
        },
      },
      points: [
        // `inset.mjs` 23-33.
        {
          type: "toward",
          id: "tip",
          from: { x: leg.inset, y: foot },
          to: { x: leg.inset * curve.slant, y: foot + gusset },
          length: { at: 0, plus: { "inset.tip": 1 } },
        },
        {
          type: "toward",
          id: "tipAim",
          from: "tip",
          to: { x: leg.inset, y: foot },
          length: gusset * curve.tip,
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
        { id: "gusset", from: { x: leg.inset, y: foot }, allowance },
        {
          id: "front",
          from: "tip",
          bend: ["tipHandle", { x: gusset * curve.top, y: split }],
          ...bent,
        },
        { id: "side", from: { x: 0, y: split }, allowance },
      ],
    },
  ];
}

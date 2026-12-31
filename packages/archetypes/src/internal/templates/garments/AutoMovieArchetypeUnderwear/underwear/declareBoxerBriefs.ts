import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionGirth } from "../garment-pattern/sectionGirth";
import type { IUnderwearPanels } from "./IUnderwearPanels";
import { sewMirrored } from "./sewMirrored";
import { share } from "./share";
import { underwearBlock } from "./underwearBlock";
import { underwearCut } from "./underwearCut";

type Piece = IAutoMovieGarmentDeclaration.IPiece;
type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

type Side = "left" | "right";
const SIDES: readonly Side[] = ["left", "right"];

/**
 * Boxer briefs of a front, a back, and a side and an inset on each leg, with the
 * hips at `Y = 0`.
 *
 * The front and the back lie in two halves along their centre line.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the pieces of Bruce with
 *   its `bulge` at 0, the least it offers
 */
export function declareBoxerBriefs(
  params: AutoMovieArchetypeUnderwear.IBlockDraft,
): IUnderwearPanels {
  const { measures } = params;
  const cut: AutoMovieArchetypeUnderwear.IBoxerBriefsCut = underwearCut(params, "boxerBriefs");
  const block: AutoMovieArchetypeUnderwear.IBoxerBriefsBlock = underwearBlock(
    params,
    "boxerBriefs",
  );
  // The inset and back keep one cut. Fit the outer panel twice only when
  // the two legs have separate measures.
  const { thighs }: AutoMovieArchetypeUnderwear.IMeasures = measures;
  const sideTape: number | undefined = params.fit === "close" && cut.height !== "thigh" ? measures.waistToSeatSide : undefined;
  const shaped: boolean = sideTape !== undefined;
  const separate: boolean = thighs !== undefined;
  const flanks: readonly Side[] = separate ? SIDES : ["left"];
  function turn(side: Side): string {
    return separate ? `${side}.turn` : "side.turn";
  }
  return {
    figures: figures(measures, cut, block, sideTape),
    pieces: SIDES.flatMap((side: Side): Piece[] => pieces(params, block, side, turn(side), shaped)),
    // The block adjusts the front to the inset. A measured fork fixes both
    // centre lengths, so turn the inset hem instead, preserving its width.
    unknowns: [
      { id: "back.turn", above: -90, below: 90 },
      ...flanks.map((side: Side): IAutoMovieGarmentDeclaration.IUnknown => ({
        id: turn(side), above: -90, below: 90,
      })),
      // The seam is shorter than both sides of the corner it rounds.
      { id: "inset.tip", from: "gusset", below: "tipMost" },
      shaped
        ? { id: "inset.turn", above: -90, below: 90 }
        : { id: "front.tusk", above: "tuskLeast", below: "tuskMost" },
    ],
    solve: [
      fit("back.turn", "left.back", "hem", "legBack"),
      ...flanks.map((side: Side): IAutoMovieGarmentDeclaration.IFitting => fit(
        turn(side), `${side}.side`, "hem", thighs ? `${side}.legSide` : "legSide",
      )),
      fit("inset.tip", "left.inset", "gusset", {
        runs: [{ piece: "left.back", run: "crotch" }],
        plus: "tipShort",
      }),
      fit(shaped ? "inset.turn" : "front.tusk", "left.front", "inset", {
        runs: [{ piece: "left.inset", run: "front" }],
      }),
    ],
    seams: [
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "front.centre", a: "left.front", b: "right.front", runs: ["centre"] }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "back.centre", a: "right.back", b: "left.back", runs: ["centre"] }).seams!,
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
          {
            ...sewMirrored(`${side}.crotch`, side, [back, "crotch"], [
              [front, "tusk"],
              [inset, "gusset"],
            ]),
            // The inset was fitted to the remaining length of this seam.
            ease: 0,
          },
        ];
      }),
    ],
    // Hold the rim at its drafted height. Raising only the hold on a low cut
    // would pull the gusset up through the wearer.
    holds: [
      {
        opening: "waist",
        level: of({ "waistRise": 1, hipLevel: 1 }),
      },
    ],
    limits: [
      ...garmentLimits("block.boxerBriefs", block, ["tusk", "inset"], {
        above: 0,
        below: 1,
        reason: "the front and the inset share the seam and the height",
      }),
      ...garmentLimits("block.boxerBriefs.hips", block.hips, ["front", "back"], { above: 0, reason: "a piece has a width" }),
      { path: "block.boxerBriefs.hips", value: of({ hipShares: 1 }), below: 1, reason: "both sides take the rest of the hips" },
      ...garmentLimits("block.boxerBriefs.leg", block.leg, ["inset", "back"], { above: 0, reason: "a piece has a width" }),
      { path: "block.boxerBriefs.leg", value: of({ legShares: 1 }), below: 1, reason: "the side takes the rest of the leg" },
      ...garmentLimits("cut.boxerBriefs", cut, ["hips", "leg", "gusset"], {
        above: 0,
        reason: "a piece has a width",
      }),
      ...garmentLimits("cut.boxerBriefs", cut, ["flare"], {
        minimum: 0,
        reason: "the front does not narrow",
      }),
      ...(cut.rise === "waist" ? [] : [{
        path: "cut.boxerBriefs.rise",
        value: cut.rise,
        minimum: 0,
        reason: "the waistband lies on or above the hips",
      }]),
      ...garmentLimits(
        "measures",
        measures,
        ["hips", "seat", "upperLeg", "waistToHips"],
        { above: 0, reason: "a measure is positive" },
      ),
      ...(shaped && cut.rise === "waist"
        ? garmentLimits("measures", measures, ["waist"], {
            above: 0, reason: "the measured waistband has a positive circumference",
          })
        : []),
      ...(measures.thighs ? SIDES.map((side: Side): IAutoMovieGarmentLimit => ({
        path: `measures.thighs.${side}`,
        value: of({ [`${side}.legSide`]: 1 }),
        above: 0,
        reason: "the inset and back must leave cloth for the outer panel",
      })) : []),
      {
        path: "measures.waistToUpperLeg",
        value: of({ hipLevel: 1 }, measures.waistToUpperLeg),
        above: 0,
        reason: "the thigh begins below the hips",
      },
      ...(sideTape === undefined ? [] : [{
        path: "measures.waistToSeatSide",
        value: sideTape,
        minimum: measures.waistToSeat,
        above: measures.waistToHips,
        reason: "the side tape must reach the seat below the high hip",
      }]),
      ...(!shaped || cut.crossSeam === undefined ? [] : [{
        path: "cut.boxerBriefs.crossSeam",
        value: cut.crossSeam,
        above: 0,
        reason: "the centre seam takes a positive share of each measured rise",
      }]),
      ...(shaped ? [
        {
          path: "measures.crossSeamFront",
          value: of({ frontDepth: 1 }),
          above: 0,
          reason: "the front fork lies below the high hip",
        },
        {
          path: "measures.crossSeam",
          value: of({ backDepth: 1 }),
          above: 0,
          reason: "the back fork lies below the high hip",
        },
      ] : []),
      ...(cut.height !== "thigh" ? [{
        path: "cut.boxerBriefs.height",
        value: cut.height,
        above: 0,
        reason: "the leg takes a positive share of the cross seam below the hips",
      }, {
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

/** One figure is sought until a run has its length. */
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

/** The shared figures and the fitting's ranges. */
function figures(
  measures: AutoMovieArchetypeUnderwear.IMeasures,
  cut: AutoMovieArchetypeUnderwear.IBoxerBriefsCut,
  block: AutoMovieArchetypeUnderwear.IBoxerBriefsBlock,
  sideTape: number | undefined,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { leg, inset, tusk } = block;
  type Formula = IAutoMovieGarmentDeclaration.Formula;
  const sum = (...values: Formula[]): Formula => ({ type: "sum", values });
  const product = (...values: Formula[]): Formula => ({ type: "product", values });
  const drop = sideTape === undefined ? "height" : "hipDepth";
  const { thighs }: AutoMovieArchetypeUnderwear.IMeasures = measures;
  return [
    { id: "hipShares", value: { type: "sum", values: [block.hips.front, block.hips.back] } },
    { id: "legShares", value: { type: "sum", values: [leg.inset, leg.back] } },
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
              { type: "sum", values: [{ type: "product", values: [measures.crossSeam, 0.5] }, "hipLevel"] },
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
    { id: "gusset.front", value: product("gusset", block.curve.front) },
    ...(sideTape !== undefined && cut.rise === "waist"
      ? [{ id: "measures.waist", value: sectionGirth(measures.waist) }]
      : []),
    // The held rim also has to span the waist on a high, shaped cut.
    {
      id: "outerGirth",
      value: {
        type: "most",
        values: [
          "measures.hips", "measures.seat",
          ...(sideTape !== undefined && cut.rise === "waist" ? ["measures.waist"] : []),
        ],
      },
    },
    { id: "girth", value: product("outerGirth", cut.hips) },
    { id: "hipDepth", value: sum("measures.waistToUpperLeg", "hipLevel") },
    {
      id: "waistRise",
      value: cut.rise === "waist" ? measures.waistToHips : product(cut.rise, "hipDepth"),
    },
    { id: "standCuff", value: GARMENT_STAND.cuff },
    ...(sideTape === undefined || cut.height === "thigh" ? [] : sideFigures(
      measures, cut.height, cut.crossSeam ?? cut.height, cut.hips, sideTape, block.lift, cut.rise === "waist",
    )),
    { id: "girth.front", value: product("girth", block.hips.front, 0.5) },
    { id: "girth.back", value: product("girth", block.hips.back, 0.5) },
    { id: "girth.flank", value: product("girth", sum(1, product(-1, "hipShares")), 0.5) },
    { id: "gusset.half", value: product("gusset", cut.hips, 0.5) },
    { id: "gusset.tusk", value: product("gusset", tusk) },
    {
      id: "waist.top",
      value: sideTape === undefined && cut.rise !== "waist"
        ? product(drop, cut.rise)
        : "waistRise",
    },
    ...(["centre", "side", "front"] as const).map((key) => ({
      id: `waist.${key}`, value: sum("waist.top", product(drop, block.lift[key])),
    })),
    { id: "waist.length", value: sum("height", "waist.top") },
    { id: "inset.rest", value: product("waist.length", sum(1, product(-1, inset))) },
    { id: "inset.split", value: sum("waist.top", product(-1, "inset.rest")) },
    { id: "inset.flare", value: product("inset.rest", cut.flare) },
    { id: "thigh", value: { type: "product", values: ["measures.upperLeg", cut.leg] } },
    { id: "legInset", value: product("thigh", leg.inset) },
    { id: "legBack", value: { type: "product", values: ["thigh", leg.back] } },
    ...(thighs
      ? SIDES.map((side: Side): IAutoMovieGarmentDeclaration.IFigure => ({
          id: `${side}.legSide`,
          value: {
            type: "sum",
            values: [
              { type: "product", values: [sectionGirth(thighs[side]), cut.leg] },
              { type: "product", values: [-1, "legBack"] },
              { type: "product", values: [-1, "thigh", leg.inset] },
            ],
          },
        }))
      : [{ id: "legSide", value: product("thigh", sum(1, product(-1, "legShares"))) }]),
    {
      id: "tipMost",
      value: sum("gusset", "gusset.half"),
    },
    { id: "tipShort", value: { type: "product", values: [-1, "gusset", tusk] } },
    ...(sideTape === undefined ? [
      { id: "tuskLeast", value: product(-1, "height") },
      { id: "tuskMost", value: product("waist.length", inset) },
    ] : []),
  ];
}

/** Keep the cross seam at centre and follow the side tape out to the leg. */
function sideFigures(
  measures: AutoMovieArchetypeUnderwear.IMeasures,
  reduction: number,
  crossSeam: number,
  hips: number,
  sideTape: number,
  lift: AutoMovieArchetypeUnderwear.IBoxerBriefsBlock["lift"],
  atWaist: boolean,
): IAutoMovieGarmentDeclaration.IFigure[] {
  // A dart ending at the seat must still take the stated intake at the
  // high hip. Extend its two legs up to the middle of the lifted waistband.
  type Formula = IAutoMovieGarmentDeclaration.Formula;
  const sum = (...values: Formula[]): Formula => ({ type: "sum", values });
  const product = (...values: Formula[]): Formula => ({ type: "product", values });
  return [
    { id: "rise", value: "waistRise" },
    { id: "backRise", value: sum("rise", product(lift.centre, "hipDepth")) },
    { id: "waistDrop", value: sum(measures.waistToHips, product(-1, "rise")) },
    { id: "frontTape", value: measures.crossSeamFront },
    { id: "backTape", value: sum(measures.crossSeam, product(-1, "frontTape")) },
    // Reduce each tape below the hold before measuring down from the hip.
    ...(["front", "back"] as const).map((face): IAutoMovieGarmentDeclaration.IFigure => ({
      id: `${face}Depth`,
      value: sum(
        product(sum(`${face}Tape`, product(-1, "waistDrop")), crossSeam),
        product(-1, face === "front" ? "rise" : "backRise"),
      ),
    })),
    { id: "centreLength", value: sum("height", "rise") },
    // A quarter of the larger section projected on the diagonal bounds
    // the initial planes. Leave room for a fold between adjacent panels.
    { id: "standDepth", value: { type: "product", values: ["outerGirth", 0.25, { type: "sqrt", of: 0.5 }] } },
    {
      id: "hipIntake",
      value: { type: "sum", values: [
        { type: "product", values: ["girth", 0.5] },
        { type: "product", values: ["measures.hips", -0.5, hips] },
      ] },
    },
    { id: "seatDrop", value: product(reduction, sum(sideTape, "hipLevel")) },
    {
      id: "flankRise",
      value: sum("rise", product(0.5, sum(lift.side, lift.front), "hipDepth")),
    },
    { id: "dartDepth", value: sum("seatDrop", "flankRise") },
    {
      id: "rimIntake",
      // A full rise has a measured end. Only a low rim extrapolates from the hip.
      value: atWaist
        ? product(0.5, sum("girth", product(-1, hips, "measures.waist")))
        : product("hipIntake", { type: "quotient", numerator: "dartDepth", denominator: "seatDrop" }),
    },
    // The hem extends one gusset width below the crotch at the back.
    { id: "outside", value: { type: "sum", values: [
      "seatDrop", "gusset",
      { type: "product", values: [reduction, "measures.waistToUpperLeg"] },
      { type: "product", values: [-1, reduction, measures.waistToSeat] },
    ] } },
  ];
}

/** The four pieces of one side, drawn as the right leg wears them. */
function pieces(
  params: AutoMovieArchetypeUnderwear.IBlockDraft,
  block: AutoMovieArchetypeUnderwear.IBoxerBriefsBlock,
  side: Side,
  turn: string,
  shaped: boolean,
): Piece[] {
  const { segments, allowance } = params;
  const { curve, leg } = block;
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const isLeft: boolean = side === "left";
  const split: Coordinate = of({ "inset.split": 1 });
  // The inset fitting subtracts gusset * tusk. Reduce the back width
  // with the hips, but keep that same length on the front.
  const halfGusset: Coordinate = of({ "gusset.half": 1 });
  // Keep the width above the seat independent of the leg opening. The
  // back and flank turn together from their matching points at the seat.
  const seat: Coordinate = of({ seatDrop: -1 });
  const long: Coordinate = shaped
    ? of({ outside: 1, seatDrop: -1 })
    : of({ "waist.length": 1 });
  const top: Coordinate = of({ "waist.top": 1 });
  const foot: Coordinate = of({ height: -1 });
  const outerFoot: Coordinate = shaped ? of({ outside: -1 }) : foot;
  // Keep the inset's outside seam as long as the flank below the split.
  const insetSplit: Coordinate = shaped
    ? of({ "inset.split": 1, height: -1, outside: 1 })
    : split;
  const backDepth: string = shaped ? "backDepth" : "height";
  const raised: Coordinate = shaped
    ? of({ frontDepth: -1 })
    : of({ height: -1, "front.tusk": 1 });
  const corner: IAutoMovieGarmentDeclaration.IPoint = { x: of({ thigh: leg.inset }), y: foot };
  const heel: IAutoMovieGarmentDeclaration.IPoint = { x: 0, y: foot };
  const insetLeg: IAutoMovieGarmentDeclaration.Point = shaped ? "leg" : corner;
  const shared = { grain: { x: 0, y: 1 } };
  const around: string | undefined = params.rings?.[`${side}Leg`];
  const ring: Pick<IAutoMovieGarmentDeclaration.IPlacement, "around"> = around === undefined
    ? {}
    : { around };
  // A single moving corner cannot reach a narrow hem. For individual thighs
  // centre the hem with equal side lengths before the waistband lifts.
  const origin: IAutoMovieGarmentDeclaration.IPoint = { x: 0, y: 0 };
  const frontLeg: IAutoMovieGarmentDeclaration.IPoint = params.measures.thighs
    ? {
        x: { ...share("x", origin, "leg", -1), plus: { "girth.flank": 1 } },
        y: share("y", origin, "leg", 1),
      }
    : { x: of({ "girth.flank": 1 }), y: outerFoot };
  const bent = { segments, allowance };
  const hem = { id: "hem", opening: `${side}.leg`, ...bent };
  const waist = { id: "waist", opening: "waist", ...bent };
  // The pieces stand about the held waistband. Keep them at their hip level.
  const level: Coordinate = of({ "waist.top": -1 });
  const flatStand = shaped && around === undefined;
  const middle = isLeft ? GARMENT_STAND.middle : -GARMENT_STAND.middle;
  return [
    {
      ...shared,
      id: `${side}.back`,
      mirror: isLeft,
      placement: {
        ...ring,
        translation: {
          x: middle,
          y: level,
          z: flatStand ? of({ standDepth: -1, standCuff: -1 }) : GARMENT_STAND.bottoms.back,
        },
        turn: { y: 180 },
      },
      points: [
        {
          type: "shift",
          id: "leg",
          from: { x: of({ "girth.back": 1 }), y: shaped ? seat : top },
          degrees: of({ "back.turn": 1 }, -90),
          length: long,
        },
        {
          type: "point",
          id: "side",
          x: of({ "girth.back": 1 }),
          y: of({ "waist.side": 1 }),
        },
      ],
      runs: [
        {
          id: "crotch",
          from: { x: 0, y: of({ [backDepth]: -1 }) },
          bend: [
            { x: halfGusset, y: of({ [backDepth]: -1 }) },
            { x: halfGusset, y: of({ [backDepth]: -1, gusset: -1 }) },
          ],
          ...bent,
        },
        {
          ...hem,
          from: { x: halfGusset, y: of({ [backDepth]: -1, gusset: -1 }) },
        },
        {
          id: "side", from: "leg", allowance,
          ...(shaped && { through: [{ x: of({ "girth.back": 1 }), y: seat }] }),
        },
        {
          ...waist,
          from: "side",
          bend: [
            "side",
            { x: of({ "girth.back": 0.5 }), y: of({ "waist.centre": 1 }) },
          ],
        },
        { id: "centre", from: { x: 0, y: of({ "waist.centre": 1 }) }, allowance },
      ],
    },
    {
      ...shared,
      id: `${side}.side`,
      mirror: isLeft,
      // Centre the flank between the front and back, facing out. The
      // waist spans both legs, so the two flanks stay outside the hips
      // until the stitches draw them in.
      placement: {
        ...ring,
        pivot: { x: of({ "girth.flank": 1 }), y: 0 },
        translation: {
          x: flatStand
            ? of({ standDepth: out, standCuff: isLeft ? 2 : -2 })
            : of({ "girth.front": out, "inset.flare": out, standCuff: out }),
          y: level,
          z: flatStand ? of({ "girth.flank": 0.5 }) : GARMENT_STAND.bottoms.front,
        },
        ...(flatStand && { turn: { y: isLeft ? 90 : -90 } }),
      },
      points: [
        {
          type: "shift",
          id: "leg",
          from: { x: 0, y: shaped ? seat : top },
          degrees: of({ [turn]: 1 }, -90),
          length: long,
        },
      ],
      // Split each flank's intake between two folds so a single sharp tip
      // does not lift the cloth away from the seat. Both release at the seat.
      ...(shaped ? {
        darts: [0.25, 0.75].map((fraction): IAutoMovieGarmentDeclaration.IDart => ({
          run: "waist",
          when: { figure: "rimIntake", positive: true },
          at: of({ "girth.flank": fraction }),
          intake: of({ rimIntake: 0.5 }),
          depth: of({ dartDepth: 1 }),
        })),
      } : {}),
      runs: [
        { ...hem, from: "leg" },
        {
          id: "front", from: frontLeg, allowance,
          ...(shaped && params.measures.thighs && { through: [{ x: of({ "girth.flank": 1 }), y: seat }] }),
        },
        {
          ...waist,
          from: { x: of({ "girth.flank": 1 }), y: of({ "waist.front": 1 }) },
        },
        {
          id: "back", from: { x: 0, y: of({ "waist.side": 1 }) }, allowance,
          ...(shaped && { through: [{ x: 0, y: seat }] }),
        },
      ],
    },
    {
      ...shared,
      id: `${side}.front`,
      mirror: !isLeft,
      placement: {
        ...ring,
        translation: {
          x: middle,
          y: level,
          z: flatStand ? of({ standDepth: 1, standCuff: 1 }) : GARMENT_STAND.bottoms.front,
        },
      },
      runs: [
        {
          id: "tusk",
          from: { x: 0, y: raised },
          // The two legs part here. Keep a stitch inside each half of the
          // short run so the join can turn without refining the whole leg.
          ...(shaped && {
            through: [0.25, 0.5, 0.75].map((fraction) => ({
              x: of({ "gusset.tusk": fraction }), y: raised,
            })),
          }),
          allowance,
        },
        {
          id: "inset",
          from: { x: of({ "gusset.tusk": 1 }), y: raised },
          bend: [
            {
              x: of({ "gusset.tusk": 1 }),
              y: shaped
                ? of({ frontDepth: -1, "gusset.front": 1 })
                : of({ height: -1, "front.tusk": 1, "gusset.front": 1 }),
            },
            {
              x: of({ "girth.front": 1, "inset.flare": 1, "gusset.front": -1 }),
              y: split,
            },
          ],
          ...bent,
        },
        {
          id: "side",
          from: { x: of({ "girth.front": 1, "inset.flare": 1 }), y: split },
          allowance,
        },
        {
          ...waist,
          from: { x: of({ "girth.front": 1 }), y: of({ "waist.front": 1 }) },
          bend: [
            { x: of({ "girth.front": 1 }), y: of({ "waist.front": 1 }) },
            { x: of({ "girth.front": 0.5 }), y: top },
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
        ...ring,
        pivot: { x: share("x", { x: 0, y: 0 }, "tip", 1), y: 0 },
        translation: {
          x: of({ "gusset.tusk": out }, middle),
          y: level,
          z: flatStand
            ? of({ standDepth: 1, standCuff: 2 })
            : of({ standCuff: 1 }, GARMENT_STAND.bottoms.front),
        },
      },
      points: [
        {
          type: "toward",
          id: shaped ? "laidTip" : "tip",
          from: corner,
          to: {
            x: of({ legInset: curve.slant }),
            y: of({ height: -1, gusset: 1 }),
          },
          length: of({ "inset.tip": 1 }),
        },
        ...(shaped ? [
          { type: "rotate" as const, id: "leg", point: corner, about: heel, degrees: of({ "inset.turn": 1 }) },
          { type: "rotate" as const, id: "tip", point: "laidTip", about: heel, degrees: of({ "inset.turn": 1 }) },
        ] : []),
        {
          type: "toward",
          id: "tipAim",
          from: "tip",
          to: insetLeg,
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
      runs: [
        { ...hem, from: heel },
        { id: "gusset", from: insetLeg, allowance },
        {
          id: "front",
          from: "tip",
          bend: ["tipHandle", { x: of({ gusset: curve.top }), y: insetSplit }],
          ...bent,
        },
        { id: "side", from: { x: 0, y: insetSplit }, allowance },
      ],
    },
  ];
}

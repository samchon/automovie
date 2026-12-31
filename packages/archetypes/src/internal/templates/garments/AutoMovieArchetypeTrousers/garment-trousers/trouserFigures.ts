import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { sectionArc } from "../garment-pattern/sectionArc";
import { trouserBlock } from "./trouserBlock";

type Figure = IAutoMovieGarmentDeclaration.IFigure;
type Formula = IAutoMovieGarmentDeclaration.Formula;

const QUARTERS = [
  ["left.front", "front", "frontLeft"],
  ["left.back", "back", "backLeft"],
  ["right.front", "front", "frontRight"],
  ["right.back", "back", "backRight"],
] as const;

/**
 * State what trousers read from the wearer's measures:
 *
 * - `rise`, `depth` and `seatLevel`, the seat's height over the fork.
 * - `<side>.<face>.seat`: the finished seat of the quarter, the widest of its
 *   sections down to the seat, each with its ease.
 * - `.seatArc`, `.waistArc` and `.skinWaist`: the eased seat, the eased waist
 *   and the skin's waist arc.
 * - `.reach` and `.belowReach`: the eased waist with what its dart takes up, and
 *   `.cutWaist`, that and the centre's share, and `.wide`, its excess over the
 *   seat.
 * - `.mouthIn` and `.mouthOut`: the arc lengths to a dart's mouth.
 * - `<side>.fork`: how far past the centre line each fork reaches, so that both quarters
 *   together go round the eased thigh.
 * - `<side>.knee`, `.belowKnee`, `.kneeRound`, `.hem` and `.thigh`: the leg to
 *   the knee or the higher hem, the girth it has there, the hem and the eased
 *   thigh.
 * - `crotch.<face>`: the eased centre seam.
 * - `corner` and `belowCorner`: the average height of the waist's side corner above the
 *   centre, and how far below it the fitted one may lie, and `<side>.corner` where none is fitted.
 * - `levels.<i>.height`, `.<quarter>` and `.<side>`, and `darts.<i>.half`.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the wider of two
 *   sections governs the seat
 */
export function trouserFigures(
  params: AutoMovieArchetypeTrousers.IParams<Formula>,
): readonly Figure[] {
  const { rise, depth } = params;
  const block = trouserBlock(params);
  return [
    { id: "rise", value: rise },
    { id: "depth", value: depth },
    { id: "corner", value: { type: "product", values: [depth, block.raise] } },
    { id: "belowCorner", value: { type: "product", values: [-1, depth] } },
    { id: "seatLevel", value: { type: "sum", values: [rise, { type: "product", values: [-1, depth] }] } },
    ...(["front", "back"] as const).map((face): Figure => ({
      id: `crotch.${face}`,
      value: { type: "sum", values: [params.crotch[face], params.crotchEase[face]] },
    })),
    ...params.levels.flatMap(({ arcs, ease }, i): Figure[] =>
      QUARTERS.map(([, , quarter]): Figure => ({
        id: `levels.${i}.${quarter}`,
        value: { type: "sum", values: [sectionArc(arcs, quarter), ease[quarter]] },
      })),
    ),
    ...QUARTERS.flatMap(([id, face, quarter]): Figure[] => {
      const dart = params.darts.find((one) => one.quarter === quarter);
      const intake: Formula = dart?.intake ?? 0;
      const optional = dart?.optional === true;
      return [
        {
          id: `${id}.seatArc`,
          value: { type: "sum", values: [sectionArc(params.seat, quarter), params.seatEase[quarter]] },
        },
        {
          id: `${id}.seat`,
          value: {
            type: "most", values: [
              `${id}.seatArc`,
              ...params.levels.map((_, i) => `levels.${i}.${quarter}`),
            ],
          },
        },
        { id: `${id}.skinWaist`, value: sectionArc(params.waist, quarter) },
        {
          id: `${id}.waistArc`,
          value: { type: "sum", values: [sectionArc(params.waist, quarter), params.waistEase[quarter]] },
        },
        ...(dart === undefined ? [] : [
          ...(optional ? [{ id: `${id}.intake`, value: dart.intake }] : []),
          ...(typeof dart.depth === "number" ? [] : [{ id: `${id}.dartDepth`, value: dart.depth }]),
          ...(typeof dart.centre === "number" ? [] : [{ id: `${id}.dartCentre`, value: dart.centre }]),
        ]),
        {
          id: `${id}.reach`,
          value: {
            type: "sum",
            values: [
              `${id}.waistArc`,
              optional ? { type: "most", values: [0, `${id}.intake`] } : intake,
            ],
          },
        },
        { id: `${id}.belowReach`, value: { type: "product", values: [-1, `${id}.reach`] } },
        {
          id: `${id}.cutWaist`,
          value: { type: "sum", values: [params.centre[face], `${id}.reach`] },
        },
        // Positive while the waist reaches farther out than the seat does.
        {
          id: `${id}.wide`,
          value: {
            type: "sum", values: [`${id}.cutWaist`, { type: "product", values: [-1, `${id}.seat`] }],
          },
        },
        ...(dart === undefined
          ? []
          : [
              {
                id: `${id}.mouthIn`,
                value: {
                  type: "sum", values: [dart.centre, { type: "product", values: [-0.5, dart.intake] }],
                },
              },
              {
                id: `${id}.mouthOut`,
                value: { type: "sum", values: [dart.centre, { type: "product", values: [0.5, dart.intake] }] },
              },
            ] satisfies Figure[]),
      ];
    }),
    ...(["left", "right"] as const).flatMap((side): Figure[] => {
      const leg: AutoMovieArchetypeTrousers.ILeg<Formula> = params[side];
      return [
        // Without the wearer's own side no length fits the corner.
        ...(params.side === undefined ? [{ id: `${side}.corner`, value: "corner" }] : []),
        ...(typeof leg.knee === "number" ? [] : [{ id: `${side}.legKnee`, value: leg.knee }]),
        ...(typeof leg.inseam === "number" ? [] : [{ id: `${side}.legInseam`, value: leg.inseam }]),
        { id: `${side}.inseam`, value: leg.inseam },
        {
          id: `${side}.shin`,
          value: { type: "sum", values: [leg.inseam, { type: "product", values: [-1, leg.knee] }] },
        },
        { id: `${side}.knee`, value: { type: "least", values: [leg.knee, leg.inseam] } },
        { id: `${side}.belowKnee`, value: { type: "product", values: [-1, `${side}.knee`] } },
        {
          id: `${side}.kneeRound`,
          value: {
            type: "leastBy", values: [
              { by: leg.inseam, value: leg.hem },
              { by: leg.knee, value: { type: "sum", values: [leg.kneeGirth, leg.ease] } },
            ],
          },
        },
        { id: `${side}.hem`, value: leg.hem },
        { id: `${side}.thigh`, value: { type: "sum", values: [leg.thigh, leg.ease] } },
        {
          id: `${side}.fork`,
          value: {
            type: "product", values: [1 / 2, {
              type: "sum", values: [`${side}.thigh`, ...["front", "back"].map((
                face,
              ): Formula => (
                { type: "product", values: [-1, `${side}.${face}.seat`] }
              ))],
            }],
          },
        },
      ];
    }),
    { id: "leg.axis", value: { type: "sum", values: [
      1, { type: "product", values: [-1, block.grainline, { type: "sum", values: [1, block.fork] }] },
    ] } },
    { id: "leg.front", value: block.leg },
    { id: "leg.back", value: garmentDifference(1, block.leg) },
    ...(["left", "right"] as const).flatMap((side) =>
      (["front", "back"] as const).flatMap((face): Figure[] => [
        { id: `${side}.${face}.axis`, value: {
          type: "product", values: [`${side}.${face}.seat`, "leg.axis"],
        } },
        ...["kneeRound", "hem"].map((girth): Figure => ({
          id: `${side}.${face}.${girth}`,
          value: { type: "product", values: [`${side}.${girth}`, `leg.${face}`, 0.5] },
        })),
      ]),
    ),
    ...params.levels.flatMap(({ drop }, i): Figure[] => [
      {
        id: `levels.${i}.height`,
        value: { type: "sum", values: [rise, { type: "product", values: [-1, drop] }] },
      },
      ...(["Left", "Right"] as const).map(
        (side): Figure => ({
          id: `levels.${i}.${side.toLowerCase()}`,
          value: {
            type: "sum",
            values: [`levels.${i}.front${side}`, `levels.${i}.back${side}`],
          },
        }),
      ),
    ]),
    ...params.darts.map(
      (dart, i): Figure => ({
        id: `darts.${i}.half`,
        value: { type: "product", values: [0.5, dart.intake] },
      }),
    ),
  ];
}

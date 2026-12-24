import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { PENELOPE_RAISE } from "../garment-pattern/PENELOPE_RAISE";
import { sectionArc } from "../garment-pattern/sectionArc";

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
 * - `levels.<i>.height` and `.<side>`, and `darts.<i>.half`.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/penelope/src/shape.mjs`
 *   103-105: the wider of two sections governs the seat.
 */
export function trouserFigures(params: Trousers.IParams): readonly Figure[] {
  const { rise, depth } = params;
  return [
    { id: "rise", value: rise },
    { id: "depth", value: depth },
    { id: "corner", value: { type: "product", values: [depth, PENELOPE_RAISE] } },
    { id: "belowCorner", value: { type: "product", values: [-1, depth] } },
    { id: "seatLevel", value: { type: "sum", values: [rise, { type: "product", values: [-1, depth] }] } },
    ...(["front", "back"] as const).map((face): Figure => ({
      id: `crotch.${face}`,
      value: { type: "sum", values: [params.crotch[face], params.crotchEase[face]] },
    })),
    ...QUARTERS.flatMap(([id, face, quarter]): Figure[] => {
      const dart = params.darts.find((one) => one.quarter === quarter);
      const intake: number = dart?.intake ?? 0;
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
              ...params.levels.map(
                ({ arcs, ease }): Formula => ({
                  type: "sum", values: [sectionArc(arcs, quarter), ease[quarter]],
                }),
              ),
            ],
          },
        },
        { id: `${id}.skinWaist`, value: sectionArc(params.waist, quarter) },
        {
          id: `${id}.waistArc`,
          value: { type: "sum", values: [sectionArc(params.waist, quarter), params.waistEase[quarter]] },
        },
        { id: `${id}.reach`, value: { type: "sum", values: [`${id}.waistArc`, intake] } },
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
      const leg: Trousers.ILeg = params[side];
      return [
        // Without the wearer's own side no length fits the corner.
        ...(params.side === undefined ? [{ id: `${side}.corner`, value: "corner" }] : []),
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
    ...params.levels.flatMap(({ drop, arcs, ease }, i): Figure[] => [
      {
        id: `levels.${i}.height`,
        value: { type: "sum", values: [rise, { type: "product", values: [-1, drop] }] },
      },
      ...(["Left", "Right"] as const).map(
        (side): Figure => ({
          id: `levels.${i}.${side.toLowerCase()}`,
          value: {
            type: "sum", values: [`front${side}`, `back${side}`].flatMap((
              name,
            ) => {
              const quarter = name as keyof Trousers.IQuarters;
              return [sectionArc(arcs, quarter), ease[quarter]];
            }),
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

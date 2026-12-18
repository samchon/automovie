import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { TITAN_BLOCK } from "./TITAN_BLOCK";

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
 *   sections down to the seat, each with its ease, as `designs/penelope/src/
 *   shape.mjs` 103-105 of freesewing/freesewing `8a8de5a271` (MIT, Joost De
 *   Cock) has the wider of two sections govern. `.belowSeat` and `.forkReach`
 *   bound the fork by it.
 * - `.seatArc`, `.waistArc` and `.skinWaist`: the eased seat, the eased waist
 *   and the skin's waist arc.
 * - `.reach` and `.belowReach`: the eased waist with what its dart takes up, and
 *   `.cutWaist`, that and the centre's share, and `.wide`, its excess over the
 *   seat.
 * - `.mouthIn` and `.mouthOut`: the arc lengths to a dart's mouth.
 * - `<side>.knee`, `.belowKnee`, `.kneeRound`, `.hem` and `.thigh`: the leg to
 *   the knee or the higher hem, the girth it has there, the hem and the eased
 *   thigh.
 * - `crotch.<face>`: the eased centre seam.
 * - `levels.<i>.height` and `.<side>`, and `darts.<i>.half`.
 */
export function trouserFigures(params: Trousers.IParams): readonly Figure[] {
  const { rise, depth } = params;
  return [
    { id: "rise", value: rise },
    { id: "depth", value: depth },
    { id: "seatLevel", value: { sum: [rise, { product: [-1, depth] }] } },
    ...(["front", "back"] as const).map((face) => ({
      id: `crotch.${face}`,
      value: { sum: [params.crotch[face], params.crotchEase[face]] },
    })),
    ...QUARTERS.flatMap(([id, face, quarter]): Figure[] => {
      const dart = params.darts.find((one) => one.quarter === quarter);
      const intake: number = dart?.intake ?? 0;
      return [
        {
          id: `${id}.seatArc`,
          value: { sum: [params.seat[quarter], params.seatEase[quarter]] },
        },
        {
          id: `${id}.seat`,
          value: {
            most: [
              `${id}.seatArc`,
              ...params.levels.map(
                ({ arcs, ease }): Formula => ({
                  sum: [arcs[quarter], ease[quarter]],
                }),
              ),
            ],
          },
        },
        { id: `${id}.belowSeat`, value: { product: [-1, `${id}.seat`] } },
        {
          id: `${id}.forkReach`,
          value: { product: [TITAN_BLOCK.fork, `${id}.seat`] },
        },
        { id: `${id}.skinWaist`, value: params.waist[quarter] },
        {
          id: `${id}.waistArc`,
          value: { sum: [params.waist[quarter], params.waistEase[quarter]] },
        },
        { id: `${id}.reach`, value: { sum: [`${id}.waistArc`, intake] } },
        { id: `${id}.belowReach`, value: { product: [-1, `${id}.reach`] } },
        {
          id: `${id}.cutWaist`,
          value: { sum: [params.centre[face], `${id}.reach`] },
        },
        // Positive while the waist reaches farther out than the seat does.
        {
          id: `${id}.wide`,
          value: {
            sum: [`${id}.cutWaist`, { product: [-1, `${id}.seat`] }],
          },
        },
        ...(dart === undefined
          ? []
          : [
              {
                id: `${id}.mouthIn`,
                value: {
                  sum: [dart.centre, { product: [-0.5, dart.intake] }],
                },
              },
              {
                id: `${id}.mouthOut`,
                value: { sum: [dart.centre, { product: [0.5, dart.intake] }] },
              },
            ]),
      ];
    }),
    ...(["left", "right"] as const).flatMap((side): Figure[] => {
      const leg: Trousers.ILeg = params[side];
      return [
        { id: `${side}.inseam`, value: leg.inseam },
        {
          id: `${side}.shin`,
          value: { sum: [leg.inseam, { product: [-1, leg.knee] }] },
        },
        { id: `${side}.knee`, value: { least: [leg.knee, leg.inseam] } },
        { id: `${side}.belowKnee`, value: { product: [-1, `${side}.knee`] } },
        {
          id: `${side}.kneeRound`,
          value: {
            leastBy: [
              { by: leg.inseam, value: leg.hem },
              { by: leg.knee, value: { sum: [leg.kneeGirth, leg.ease] } },
            ],
          },
        },
        { id: `${side}.hem`, value: leg.hem },
        { id: `${side}.thigh`, value: { sum: [leg.thigh, leg.ease] } },
      ];
    }),
    ...params.levels.flatMap(({ drop, arcs, ease }, i): Figure[] => [
      {
        id: `levels.${i}.height`,
        value: { sum: [rise, { product: [-1, drop] }] },
      },
      ...(["Left", "Right"] as const).map(
        (side): Figure => ({
          id: `levels.${i}.${side.toLowerCase()}`,
          value: {
            sum: [`front${side}`, `back${side}`].flatMap((name) => {
              const quarter = name as keyof Trousers.IQuarters;
              return [arcs[quarter], ease[quarter]];
            }),
          },
        }),
      ),
    ]),
    ...params.darts.map(
      (dart, i): Figure => ({
        id: `darts.${i}.half`,
        value: { product: [0.5, dart.intake] },
      }),
    ),
  ];
}

import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

const { bar, easedRing } = ROUND_DRESSES;

/** A saddle seen from above: broad behind, narrow at the nose toward +Z. */
const SADDLE: IDetailForm.Dress = carvedForm("z", [
  [0, 0.5, 0.5, 2.6],
  [0.05, 0.82, 0.8, 2.6],
  [0.16, 0.97, 0.96, 2.8],
  [0.26, 1, 1, 2.8],
  [0.4, 0.86, 1, 2.8],
  [0.52, 0.6, 0.98, 2.6],
  [0.66, 0.38, 0.94, 2.5],
  [0.85, 0.3, 0.86, 2.4],
  [0.96, 0.24, 0.74, 2.3],
  [1, 0.14, 0.5, 2.2],
]);

/** Blades on a hub between two rings, as in the fan of a rowing machine. */
const FAN: IDetailForm.Dress = piecedForm(
  { dress: bar, size: [0.26, 1, 0.26] },
  ...([0.42, -0.42] as const).map((up): IDetailForm.IPiece => ({
    dress: ringForm([[1, 0], [1, 1], [0, 1], [0, 0]], 0.9), size: [1, 0.06, 1], at: [0, up, 0],
  })),
  { dress: APPARATUS_DRESSES.sheetZ, size: [0.36, 0.84, 0.02], at: [0.3, 0, 0], round: [16] },
);

/** The layers of a rolled mat, shares of the way from its core to its side. */
const LAYERS = [0.27, 0.42, 0.57, 0.72, 0.87] as const;

/** A coil seen at both ends of a rolled mat, whose edge ends at its side. */
const ROLLED: IDetailForm.Dress = ringForm([
  [0, 0],
  ...LAYERS.flatMap((at) => [
    [difference<never>(at, 0.05), 0], [at, 0, 0.05], [sum<never>(at, 0.02), 0],
  ] as const),
  [0.96, 0],
  [1, 0, 0.04],
  [1, 1, -0.04],
  [0.96, 1],
  ...[...LAYERS].reverse().flatMap((at) => [
    [sum<never>(at, 0.02), 1], [at, 1, -0.05], [difference<never>(at, 0.05), 1],
  ] as const),
  [0, 1],
]);

/** Which form draws each part of the training apparatus. */
export const TRAINING_DRESSES = {
  exerciseBike: [
    [/^base$/, APPARATUS_DRESSES.sheetY], [/^(seatPost|stem)$/, easedRing], [/^(saddlePin|barPin|barSlide|downTube|axle|stay-)/, bar],
    [/^crank-/, turnedForm([[0.8, 0], [1, 0, 0.3], [1, 0.12], [0.76, 0.2], [0.7, 0.8], [0.9, 0.88], [0.9, 1, -0.3], [0.7, 1]])],
    [/^flywheel$/, APPARATUS_DRESSES.flywheel], [/^saddle$/, SADDLE], [/^handlebar$/, APPARATUS_DRESSES.twoGrips], [/^pedal-/, APPARATUS_DRESSES.treadY],
  ],
  exerciseMat: [[/^mat$/, APPARATUS_DRESSES.matY]],
  rolledMat: [[/^mat$/, ROLLED]],
  heavyBag: [
    [/^bag$/, turnedForm([
      [0.6, 0], [0.88, 0, 0.03], [0.98, 0, 0.12], [1, 0, 0.24], [1, 0.14], [0.985, 0.143], [0.985, 0.15], [1, 0.153],
      [1, 0.5], [0.985, 0.503], [0.985, 0.51], [1, 0.513], [1, 0.84], [0.985, 0.843], [0.985, 0.85], [1, 0.853],
      [1, 1, -0.2], [0.98, 1, -0.1], [0.9, 1, -0.03], [0.6, 1],
    ])],
    [/^chain$/, turnedForm([
      [0.5, 0],
      ...Array.from({ length: 14 }, (_, link): IDetailForm.Meridian<IDetailForm.Length<never>> =>
        [[1, quotient<never>(sum<never>(link, 0.2), 14)], [1, quotient<never>(sum<never>(link, 0.7), 14)], [0.45, quotient<never>(sum<never>(link, 0.95), 14)]]).flat(),
      [0.5, 1],
    ])],
  ],
  jumpRope: [[/Handle$/, APPARATUS_DRESSES.grip]],
  jumpRopeHandle: [[/^barrel$/, APPARATUS_DRESSES.grip]],
  plyoBox: [[/^(lid|bottom)$/, APPARATUS_DRESSES.sheetY]],
  pullUpBar: [[/^bar$/, APPARATUS_DRESSES.beadedBar], [/^upright-/, APPARATUS_DRESSES.cappedPost], [/^plate-/, APPARATUS_DRESSES.boltedY]],
  rowingMachine: [
    [/^rail$/, APPARATUS_DRESSES.tubeZ], [/^(front|rear)Foot$/, APPARATUS_DRESSES.sheetZ], [/^seat$/, APPARATUS_DRESSES.cushionY], [/^flywheel$/, APPARATUS_DRESSES.matX],
    // An open housing: two moulded shells with round corners that meet in the middle.
    [/^flywheel$/, workedEdge("z", [
      [0, 0.02], [0.01, 0.008], [0.03, 0], [0.485, 0], [0.49, 0.008], [0.51, 0.008], [0.515, 0],
      [0.97, 0], [0.99, 0.008], [1, 0.02],
    ], 0.09)],
    [/^fan$/, FAN], [/^(fanAxle|fanStay-.*)$/, bar], [/FootPlate$/, APPARATUS_DRESSES.treadBack], [/^handle$/, APPARATUS_DRESSES.twoGrips],
  ],
  sled: [
    [/^base$/, piecedForm(
      ...([0.44, -0.44] as const).map((side): IDetailForm.IPiece => ({ dress: APPARATUS_DRESSES.tubeZ, size: [0.12, 1, 1], at: [side, 0, 0] })),
      { dress: APPARATUS_DRESSES.sheetY, size: [0.8, 0.35, 0.94], at: [0, 0.3, 0] },
      ...([0.42, -0.42] as const).map((end): IDetailForm.IPiece => ({ dress: APPARATUS_DRESSES.tubeX, size: [0.8, 0.5, [0, 0.08]], at: [0, 0, end] })),
    )],
    [/Pole$/, APPARATUS_DRESSES.cappedPost],
  ],
  springboard: [
    // The carpet rolls over the sides of the deck, in metres whatever the width of the board.
    [/^board$/, { type: "finish", bodies: [{ form: { type: "edge", stations: [
      [0, 0.006], [[0, 0.0025], 0.003], [[0, 0.007], 0.001], [[0, 0.014], 0],
      [[1, -0.014], 0], [[1, -0.007], 0.001], [[1, -0.0025], 0.003], [1, 0.006],
    ] } }] }],
    [/^base$/, APPARATUS_DRESSES.sheetY],
  ],
  trampoline: [[/^bed$/, APPARATUS_DRESSES.matY], [/^rail-/, bar], [/^leg-/, ROUND_DRESSES.legFromFoot]],
  woodenDummy: [
    [/^trunk$/, turnedForm([
      [0.7, 0], [0.92, 0, 0.06], [0.98, 0, 0.18], [1, 0, 0.36], [1, 0.66], [0.97, 0.665], [0.97, 0.675], [1, 0.68],
      [1, 1, -0.6], [0.97, 1, -0.36], [0.88, 1, -0.16], [0.7, 1, -0.04], [0.5, 1],
    ])],
    [/^arm/, turnedForm([[1, 0], [1, 0.3], [0.94, 0.5], [0.8, 1, -0.3], [0.7, 1, -0.08], [0.5, 1]])],
    [/^legUpper$/, turnedForm([[0.96, 0], [1, 0.3], [1, 0.8], [0.94, 1, -0.4], [0.8, 1]])],
    // A planed board with broken edges.
    [/^slat-/, edgedForm("x", "z", 0.15, [[0, 0.1], [0, 0, 0.1], [1, 0, -0.1], [1, 0.1]])], [/^post-/, APPARATUS_DRESSES.tubeY],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

import { APPARATUS_DRESSES as A } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

const { bar, easedRing } = ROUND_DRESSES;

/** A tube that a pin slides in, or a plain bar where it is one. */
const POST: IDetailForm.Dress = (cell) => (cell.bore === undefined ? bar : easedRing)(cell);

/** A saddle seen from above: broad behind, narrow at the nose toward +Z. */
const SADDLE: IDetailForm.Dress = carvedForm("z", [
  [0, 0.5, 0.5, 2.6], [0.05, 0.82, 0.8, 2.6], [0.16, 0.97, 0.96, 2.8], [0.26, 1, 1, 2.8], [0.4, 0.86, 1, 2.8],
  [0.52, 0.6, 0.98, 2.6], [0.66, 0.38, 0.94, 2.5], [0.85, 0.3, 0.86, 2.4], [0.96, 0.24, 0.74, 2.3], [1, 0.14, 0.5, 2.2],
]);

/** Blades on a hub between two rings, as in the fan of a rowing machine. */
const FAN: IDetailForm.Dress = piecedForm(
  { dress: bar, size: [0.26, 1, 0.26] },
  ...([0.42, -0.42] as const).map((up): IDetailForm.IPiece => ({
    dress: ringForm([[1, 0], [1, 1], [0, 1], [0, 0]], 0.9), size: [1, 0.06, 1], at: [0, up, 0],
  })),
  { dress: A.sheetZ, size: [0.36, 0.84, 0.02], at: [0.3, 0, 0], round: [16] },
);

/** A coil seen at both ends of a rolled mat, whose edge ends at its side. */
const coil = (core: boolean): IDetailForm.Dress => {
  const layers = [0.12, 0.27, 0.42, 0.57, 0.72, 0.87].filter((at) => !core || at > 0.15);
  const [first, last]: readonly IDetailForm.Meridian[] = [
    layers.flatMap((at): IDetailForm.Meridian => [[at - 0.05, 0], [at, 0, 0.05], [at + 0.02, 0]]),
    [...layers].reverse().flatMap((at): IDetailForm.Meridian => [[at + 0.02, 1], [at, 1, -0.05], [at - 0.05, 1]]),
  ];
  const side: IDetailForm.Meridian = [[0.96, 0], [1, 0, 0.04], [1, 1, -0.04], [0.96, 1]];
  return core
    ? ringForm([[0, 0], ...first!, ...side, ...last!, [0, 1]])
    : turnedForm([...first!, ...side, ...last!]);
};
const [ROLLED, ROLLED_ON_CORE] = [coil(false), coil(true)];

/** Which form draws each part of the training apparatus. */
export const TRAINING_DRESSES = {
  exerciseBike: [
    [/^base$/, A.sheetY], [/^(seatPost|stem)$/, POST], [/^(saddlePin|barPin|barSlide|downTube|axle|stay-)/, bar],
    [/^crank-/, turnedForm([[0.8, 0], [1, 0, 0.3], [1, 0.12], [0.76, 0.2], [0.7, 0.8], [0.9, 0.88], [0.9, 1, -0.3], [0.7, 1]])],
    [/^flywheel$/, A.flywheel], [/^saddle$/, SADDLE], [/^handlebar$/, A.twoGrips], [/^pedal-/, A.treadY],
  ],
  exerciseMat: [[/^mat$/, A.matY]],
  rolledMat: [[/^mat$/, (cell) => (cell.bore === undefined ? ROLLED : ROLLED_ON_CORE)(cell)]],
  heavyBag: [
    [/^bag$/, turnedForm([
      [0.6, 0], [0.88, 0, 0.03], [0.98, 0, 0.12], [1, 0, 0.24], [1, 0.14], [0.985, 0.143], [0.985, 0.15], [1, 0.153],
      [1, 0.5], [0.985, 0.503], [0.985, 0.51], [1, 0.513], [1, 0.84], [0.985, 0.843], [0.985, 0.85], [1, 0.853],
      [1, 1, -0.2], [0.98, 1, -0.1], [0.9, 1, -0.03], [0.6, 1],
    ])],
    [/^chain-/, turnedForm([
      [0.5, 0],
      ...Array.from({ length: 14 }, (_, link): IDetailForm.Meridian =>
        [[1, (link + 0.2) / 14], [1, (link + 0.7) / 14], [0.45, (link + 0.95) / 14]]).flat(),
      [0.5, 1],
    ])],
  ],
  jumpRope: [[/Handle$/, A.grip]],
  jumpRopeHandle: [[/^barrel$/, A.grip]],
  plyoBox: [[/^(lid|bottom)$/, A.sheetY]],
  pullUpBar: [[/^bar$/, A.beadedBar], [/^upright-/, A.cappedPost], [/^plate-/, A.boltedY]],
  rowingMachine: [
    [/^rail$/, A.tubeZ], [/^(front|rear)Foot$/, A.sheetZ], [/^seat$/, A.cushionY], [/^flywheel$/, A.matX],
    [/^fan$/, FAN], [/^(fanAxle|fanStay-.*)$/, bar], [/FootPlate$/, A.treadBack], [/^handle$/, A.twoGrips],
  ],
  sled: [
    [/^base$/, piecedForm(
      ...([0.44, -0.44] as const).map((side): IDetailForm.IPiece => ({ dress: A.tubeZ, size: [0.12, 1, 1], at: [side, 0, 0] })),
      { dress: A.sheetY, size: [0.8, 0.35, 0.94], at: [0, 0.3, 0] },
      ...([0.42, -0.42] as const).map((end): IDetailForm.IPiece => ({ dress: A.tubeX, size: [0.8, 0.5, [0, 0.08]], at: [0, 0, end] })),
    )],
    [/Pole$/, A.cappedPost],
  ],
  springboard: [[/^base$/, A.sheetY]],
  trampoline: [[/^bed$/, A.matY], [/^rail-/, bar], [/^leg-/, ROUND_DRESSES.legFromFoot]],
  woodenDummy: [
    [/^trunk$/, turnedForm([
      [0.7, 0], [0.92, 0, 0.06], [0.98, 0, 0.18], [1, 0, 0.36], [1, 0.66], [0.97, 0.665], [0.97, 0.675], [1, 0.68],
      [1, 1, -0.6], [0.97, 1, -0.36], [0.88, 1, -0.16], [0.7, 1, -0.04], [0.5, 1],
    ])],
    [/^arm/, turnedForm([[1, 0], [1, 0.3], [0.94, 0.5], [0.8, 1, -0.3], [0.7, 1, -0.08], [0.5, 1]])],
    [/^legUpper$/, turnedForm([[0.96, 0], [1, 0.3], [1, 0.8], [0.94, 1, -0.4], [0.8, 1]])],
    // A planed board with broken edges.
    [/^slat-/, edgedForm("x", "z", 0.15, [[0, 0.1], [0, 0, 0.1], [1, 0, -0.1], [1, 0.1]])], [/^post-/, A.tubeY],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

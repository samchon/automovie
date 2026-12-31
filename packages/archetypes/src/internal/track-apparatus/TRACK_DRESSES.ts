import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

const { bar } = ROUND_DRESSES;

/** The two ends or sides of a frame. */
const ENDS = [1, -1] as const;

/** A crossbar in bands, each a little sunk against the next one. */
const BANDED: IDetailForm.Dress = turnedForm([
  [0.8, 0],
  [1, 0, 0.2],
  [1, 0.2],
  [0.95, 0.201],
  [0.95, 0.4],
  [1, 0.401],
  [1, 0.599],
  [0.95, 0.6],
  [0.95, 0.799],
  [1, 0.8],
  [1, 1, -0.2],
  [0.8, 1],
]);

/** A door leaf: a frame of tube with bars across it, padded on the side of the horse, 1 for +Z. */
const leaf = (horse: 1 | -1): IDetailForm.Dress => piecedForm(
  { dress: APPARATUS_DRESSES.matZ, size: [0.9, 0.94, 0.4], at: [0, 0, scaled<never>(0.2, horse)] },
  ...ENDS.flatMap((side): IDetailForm.IPiece[] => [
    { dress: APPARATUS_DRESSES.tubeY, size: [0.08, 1, 1], at: [scaled<never>(0.46, side), 0, 0] },
    { dress: APPARATUS_DRESSES.tubeX, size: [0.84, 0.05, 1], at: [0, scaled<never>(0.475, side), 0] },
  ]),
  ...([-0.2, 0.1] as const).map((up): IDetailForm.IPiece =>
    ({ dress: APPARATUS_DRESSES.tubeX, size: [0.84, 0.03, 0.8], at: [0, up, scaled<never>(-0.1, horse)] })),
);

/** Teeth along the top of a rail, which hold the clamps of a starting block. */
const RACK: IDetailForm.Dress = piecedForm(
  { dress: APPARATUS_DRESSES.tubeZ, size: [1, 0.8, 1], at: [0, -0.1, 0] },
  ...Array.from({ length: 24 }, (_, tooth): IDetailForm.IPiece => ({
    dress: slabForm("x", [[-1, -1], [1, 0.4], [1, 1], [-1, 1]], [[0, 1], [1, 1]]),
    size: [0.5, 0.2, 0.026],
    at: [0, 0.4, scaled<never>(0.04, difference<never>(tooth, 11.5))],
  })),
);

/** The face that a foot pushes against: rubber with ribs across it. */
const FOOT_FACE: IDetailForm.Dress = piecedForm(
  { dress: APPARATUS_DRESSES.sheetZ, size: [1, 1, 0.6], at: [0, 0, -0.2] },
  ...Array.from({ length: 9 }, (_, rib): IDetailForm.IPiece => ({
    dress: APPARATUS_DRESSES.sheetZ, size: [0.9, 0.05, 0.5], at: [0, scaled<never>(0.1, difference<never>(rib, 4)), 0.25],
  })),
);

/** Which form draws each part of the apparatus of the track. */
export const TRACK_DRESSES = {
  highJump: [
    [/^base-/, APPARATUS_DRESSES.sheetY], [/^upright-/, APPARATUS_DRESSES.cappedPost], [/^(arm|peg|backing)-/, bar], [/^support-/, APPARATUS_DRESSES.sheetY],
    [/^crossbar$/, BANDED],
  ],
  hurdle: [
    [/^bar$/, workedEdge("x", [[0, 0.08], [0.0005, 0.03], [0.0015, 0], [0.9985, 0], [0.9995, 0.03], [1, 0.08]])],
    [/Foot$/, APPARATUS_DRESSES.tubeZ], [/Upright$/, APPARATUS_DRESSES.cappedPost], [/Weight$/, APPARATUS_DRESSES.sheetY], [/^crossRail$/, bar],
  ],
  jumpPit: [[/^board$/, piecedForm(
    // The strip that takes the print of a foot lies beyond the line, toward the sand.
    { dress: APPARATUS_DRESSES.sheetY, size: [1, 1, 0.92], at: [0, 0, -0.04] },
    { dress: roundedBox(0.15), size: [1, 0.96, 0.07], at: [0, -0.02, 0.465] },
  )]],
  raceRail: [[/^post$/, APPARATUS_DRESSES.cappedPost]],
  startingBlock: [
    [/^rail$/, RACK], [/^spike$/, turnedForm([[1, 0], [1, 0.3], [0.7, 0.34], [0.2, 0.96], [0, 1]])],
    [/Clamp$/, APPARATUS_DRESSES.sheetY], [/Plate$/, APPARATUS_DRESSES.sheetZ], [/Cover$/, FOOT_FACE],
  ],
  startingGate: [
    [/^beam-/, APPARATUS_DRESSES.tubeX], [/^partition$/, APPARATUS_DRESSES.matX], [/^post-/, APPARATUS_DRESSES.cappedPost], [/^leaf/, leaf(-1)],
    [/^rear-leaf/, leaf(1)],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

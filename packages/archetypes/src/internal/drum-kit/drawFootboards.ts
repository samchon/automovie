import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { DRUM_KIT_BUILD } from "./DRUM_KIT_BUILD";

/** The footboards of a kit's two pedals. */
export function drawFootboards(build: AutoMovieArchetypeDrumKit.IParams["build"]) {
  const { pedal } = { ...DRUM_KIT_BUILD, ...build };
  const length = quantity<AutoMovieArchetypeDrumKit.Dimension>("pedalLength");
  const form = FOOTBOARD<AutoMovieArchetypeDrumKit.Dimension>({
    size: { x: scaled(pedal.plate, length), y: scaled(pedal.thickness, length), z: length },
  });
  return ["kickPedalPlate", "hiHatPedalPlate"].map((part) => ({ part, form }));
}

/** A slot along the footboard between two shares of its length, beside its middle line. */
const slot = (from: number, to: number, aside: number): IDetailForm.Outline => [
  [from, aside - 0.07], [to, aside - 0.07], [to + 0.03, aside], [to, aside + 0.07], [from, aside + 0.07],
  [from - 0.03, aside],
];

/** A footboard with its slots, its hinge at the heel and its stop at the toe. */
const FOOTBOARD: IDetailForm.Dress = piecedForm(
  {
    dress: plateForm(
      "y",
      [[-1, -0.72], [0.7, -1], [0.94, -0.9], [1, -0.6], [1, 0.6], [0.94, 0.9], [0.7, 1], [-1, 0.72]],
      [-0.6, 0, 0.6].flatMap((aside) => [slot(-0.6, -0.1, aside), slot(0.1, 0.6, aside)]),
      { inset: 0.02, run: 0.25 },
    ),
    size: [1, 0.6, 1],
    at: [0, 0.2, 0],
  },
  { dress: easedForm(0.2), size: [0.7, 0.4, 0.06], at: [0, -0.3, -0.45] },
  { dress: easedForm(0.2), size: [0.5, 0.4, 0.06], at: [0, -0.3, 0.45] },
);

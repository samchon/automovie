import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { DRUM_KIT_BUILD } from "./DRUM_KIT_BUILD";
import { drumDress } from "./drumDress";

/** The visible parts of a kit. */
export function drumKitDress(
  build: AutoMovieArchetypeDrumKit.IParams["build"],
): readonly IDetailForm.Row[] {
  const { drum } = { ...DRUM_KIT_BUILD, ...build };
  return [
    // A cushion over a welted seam.
    [/^throneSeat$/, turnedForm([
      [0.86, 0], [0.94, 0.06], [0.95, 0.2], [0.99, 0.22], [1, 0.26], [0.99, 0.3], [0.955, 0.33], [0.985, 0.5],
      [1, 0.65], [0.98, 0.82], [0.93, 0.94], [0.84, 1], [0, 1],
    ])],
    [/^tomFloorLeg\d$/, ROUND_DRESSES.legFromFoot],
    [/(Leg\d|^spur(Left|Right))$/, ROUND_DRESSES.leg],
    [/^hiHatStand$/, ROUND_DRESSES.boredTelescope],
    [/^tomHighStand$/, turnedForm([
      [0, 0], [0.5, 0, 0.134], [0.87, 0, 0.5], [0.88, 0, 1], [0.88, 1, -2], [0.97, 1, -2], [1, 1, -1.9],
      [1, 1, -1], [0.87, 1, -0.5], [0.5, 1, -0.134], [0, 1],
    ])],
    [/Stand$/, ROUND_DRESSES.telescope],
    ...drumDress("bassDrum|snare|tomHigh|tomFloor", drum, true),
    [/^(hiHat|hiHatLower|rideCymbal|crashCymbal)$/, ringForm([
      [0.985, 0], [1, 0.08], [0.985, 0.16], [0.9, 0.34], [0.7, 0.64], [0.45, 0.88], [0.24, 1], [0, 1],
      [0, 0.82], [0.24, 0.8], [0.45, 0.7], [0.7, 0.46], [0.9, 0.16],
    ])],
    [/Bell$/, ringForm([
      [1, 0], [0.95, 0.3], [0.82, 0.62], [0.62, 0.84], [0.38, 0.97], [0.2, 1], [0, 1], [0, 0],
    ])],
    [/Felt$/, ROUND_DRESSES.felt],
    [/Nut$/, ROUND_DRESSES.wingNut],
    [/^(kick|hiHat)PedalHeel$/, piecedForm(
      {
        dress: plateForm("x", [[-1, -1], [1, -1], [1, -0.7], [0.75, 0.55], [-0.4, 0.75], [-1, 0.4]]),
        size: [1, 1, 1],
      },
      // The hinge's knuckles.
      ...[-0.34, 0, 0.34].map((x): IDetailForm.IPiece => ({
        dress: carvedForm("x", [[0, 0.9, 0.9], [0.06, 1, 1], [0.94, 1, 1], [1, 0.9, 0.9]]),
        size: [0.2, 0.2, 0.4],
        at: [x, 0.4, 0.28],
      })),
    )],
    [/^kickPost(Left|Right)$/, turnedForm([
      [0, 0], [0.7, 0, 0.29], [0.8, 0, 1], [0.8, 1, -2.4], [0.94, 1, -2.35], [1, 1, -2.2], [1, 1, -1],
      [0.87, 1, -0.5], [0.5, 1, -0.134], [0, 1],
    ])],
    [/^beaterRod$/, turnedForm([
      [0.85, 0], [1, 0, 0.15], [1, 0.4], [0.93, 0.41], [0.93, 0.94], [0.8, 1],
    ])],
    // A hard felt drum on its side, which strikes the skin where the ball does.
    [/^beaterHead$/, piecedForm(
      {
        dress: carvedForm("x", [[0, 0.88, 0.88], [0.1, 0.97, 0.97], [0.22, 1, 1], [0.78, 1, 1], [0.9, 0.97, 0.97], [1, 0.88, 0.88]]),
        size: [0.74, 1, 1],
      },
      { dress: carvedForm("x", [[0, 0.9, 0.9], [0.06, 1, 1], [0.94, 1, 1], [1, 0.9, 0.9]]), size: [0.86, 0.3, 0.3] },
    )],
    [/(Spike|^hiHatRod|Rail(Left|Right)|ToeBar|^kickAxle|^tomHighArm)$/, ROUND_DRESSES.bar],
  ];
}

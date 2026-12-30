import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/**
 * The shell with its bearing edges, the skins with their collars and the flanged hoops of
 * the named drums.
 *
 * @param lugs Whether the shell bears lugs and rods and the hoops their ears. A drum that
 *   declares its own rods shows none here.
 */
export function drumDress(
  drums: string,
  { shell, hoop }: AutoMovieArchetypeDrumKit.IDrum,
  lugs: boolean,
): readonly IDetailForm.Row[] {
  /** From the shell to the outside of the hoop, a share of the drum's diameter. */
  const room = scaled<never>(0.5, difference<never>(hoop.wide, 1));
  const wall = ringForm(
    [
      [0.4, 0],
      [1, 0.02],
      [1, 0.98],
      [0.4, 1],
      [0, 0.97],
      [0, 0.03],
    ],
    difference<never>(1, scaled<never>(2, shell)),
  );
  // The hoop is wider than the skin by the same room on either side.
  const flange = ringForm([
    [0.8, 0],
    [1, 0.05],
    [1, 0.12],
    [0.8, 0.2],
    [0.4, 0.26],
    [0.4, 0.78],
    [0.8, 0.84],
    [1, 0.9],
    [1, 0.96],
    [0.8, 1],
    [0.1, 1],
    [0, 0.96],
    [0, 0],
  ]);
  const share = quotient<never>(room, hoop.wide);
  const rod = scaled<never>(0.45, room);
  return [
    [
      new RegExp(`^(${drums})$`),
      lugs
        ? piecedForm(
            { dress: wall, size: [1, 1, 1] },
            {
              dress: easedForm(0.25),
              size: [room, 0.24, [0, 0.055]],
              at: [sum<never>(0.5, scaled<never>(0.5, room)), 0, 0],
              round: [LUGS, 0.5],
            },
            {
              dress: ROUND_DRESSES.bar,
              size: [rod, 1, [0, rod]],
              at: [sum<never>(0.5, scaled<never>(0.55, room)), 0, 0],
              round: [LUGS, 0.5],
            },
          )
        : wall,
    ],
    [
      new RegExp(`^(${drums})(Head|Resonant)$`),
      turnedForm([
        [0.96, 0],
        [0.99, 0.12],
        [1, 0.4],
        [1, 0.6],
        [0.99, 0.88],
        [0.96, 1],
      ]),
    ],
    [
      new RegExp(`^(${drums})(Resonant)?Hoop$`),
      lugs
        ? piecedForm(
            { dress: flange, size: [1, 1, 1] },
            {
              dress: easedForm(0.2),
              size: [scaled<never>(0.9, share), 0.6, [0, 0.04]],
              at: [difference<never>(0.5, scaled<never>(0.5, share)), 0, 0],
              round: [LUGS, 0.5],
            },
          )
        : flange,
    ],
  ];
}

/** Lugs round a drum of a kit. */
const LUGS: number = 8;

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";
import { easedRound } from "./easedRound";
import { flutedKnob } from "./flutedKnob";
import { piecedForm } from "./piecedForm";
import { plateForm } from "./plateForm";
import { ringForm } from "./ringForm";
import { turnedForm } from "./turnedForm";

/** Straight sides between the hemispherical foot and the tube. */
const RUBBER: IDetailForm.Meridian = [
  [1, 0, 4],
  [0.92, 0, 4.4],
  [0.74, 0, 4.4],
  [0.72, 0, 4.5],
];

/** Round parts that many families have. */
export const ROUND_DRESSES = {
  /** A bar or disc whose two edges are cut. */
  bar: easedRound(0.2),

  /** A round-ended leg from its hub down to a rubber foot. */
  leg: turnedForm([
    [0, 0], [0.5, 0, 0.134], [0.7, 0, 0.4], [0.72, 0, 0.7],
    ...[...RUBBER].reverse().map(([radius, height, rise = 0]) =>
      [radius, difference<never>(1, height), scaled<never>(-1, rise)] as const),
    { center: [0, [1, -1]], radius: 1, from: 0, to: 90 },
  ]),

  /** The same leg from its foot up. */
  legFromFoot: turnedForm([
    { center: [0, [0, 1]], radius: 1, from: -90, to: 0 },
    ...RUBBER, [0.72, 1, -0.7], [0.7, 1, -0.4], [0.5, 1, -0.134], [0, 1],
  ]),

  /** Two tubes that slide in each other, with a clamp at the mouth of the wide one. */
  telescope: turnedForm([
    [0.8, 0], [0.88, 0, 0.08], [0.88, 0.5], [0.97, 0.5], [1, 0.5, 0.05], [1, 0.5, 1.6], [0.94, 0.5, 1.7],
    [0.72, 0.5, 1.7], [0.7, 0.5, 1.75], [0.7, 1, -0.06], [0.64, 1],
  ]),

  /** The same tubes round a rod. */
  boredTelescope: ringForm([
    [0.6, 0], [0.7, 0, 0.1], [0.7, 0.5], [0.93, 0.5], [1, 0.5, 0.1], [1, 0.5, 4], [0.9, 0.5, 4.2],
    [0.45, 0.5, 4.2], [0.4, 0.5, 4.3], [0.4, 1, -0.1], [0.3, 1], [0, 1], [0, 0],
  ]),

  /** A felt washer. */
  felt: ringForm([[0.8, 0], [0.95, 0.08], [1, 0.3], [1, 0.7], [0.95, 0.92], [0.8, 1], [0, 1], [0, 0]]),

  /** A nut that two wings turn. */
  wingNut: piecedForm(
    {
      dress: turnedForm([[0.94, 0], [1, 0.06], [1, 0.3], [0.8, 0.45], [0.72, 0.9], [0.62, 1]]),
      size: [0.66, 1, 0.66],
    },
    {
      dress: plateForm("z", [[-1, -0.7], [0.1, -0.9], [0.9, 0.1], [1, 0.7], [0.75, 1], [0.35, 0.8], [-1, 0.2]]),
      size: [0.38, 1, 0.24],
      at: [0.31, 0, 0],
      round: [2],
    },
  ),

  /** A knob whose side is knurled between two smooth edges. */
  knurled: flutedKnob(24, 0.94),

  /** A sleeve whose rims are broken outside and inside, as a turned or a moulded one is. */
  easedRing: ringForm([
    [0.7, 0], [1, 0, 0.3], [1, 1, -0.3], [0.7, 1], [0.2, 1], [0, 1, -0.2], [0, 0, 0.2], [0.2, 0],
  ]),

  /** A thin annular plate. Break the edges in shares of the plate height and radial width. */
  annularPlate: ringForm([
    [0.98, 0], [1, 0.3], [1, 0.7], [0.98, 1], [0.01, 1], [0, 0.8], [0, 0.2], [0.01, 0],
  ]),

  /** A round wire or tube bent to a ring. */
  ring: ringForm([
    [0.5, 0], [0.75, 0.067], [0.933, 0.25], [1, 0.5], [0.933, 0.75], [0.75, 0.933], [0.5, 1],
    [0.25, 0.933], [0.067, 0.75], [0, 0.5], [0.067, 0.25], [0.25, 0.067],
  ]),

  /** A struck or moulded disc: a raised rim round a lower field on both of its faces. */
  rimmedDisc: turnedForm([
    [0, 0.1], [0.84, 0.1], [0.88, 0], [0.97, 0], [1, 0.1], [1, 0.9], [0.97, 1], [0.88, 1], [0.84, 0.9], [0, 0.9],
  ]),

  /** A moulded handgrip: a guard at each end and a swell under the palm between them. */
  contouredGrip: turnedForm([
    [0.86, 0], [1, 0, 0.15], [1, 0.05], [0.84, 0.13], [0.88, 0.28], [0.93, 0.5], [0.88, 0.72], [0.84, 0.87],
    [1, 0.95], [1, 1, -0.15], [0.86, 1],
  ]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;

import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { windings } from "../detail-forms/windings";

/** Wires of a basket round its axis. */
const WIRES = [
  [0, 1],
  [0.25, 1],
  [0.45, 0],
  [0.8, 0],
] as const;

/** The parts of a floor stand, whichever its foot and its top. */
const STAND: readonly IDetailForm.Row[] = [
  [/^leg$/, ROUND_DRESSES.leg],
  // A cast disc on a rubber ring, with a raised boss for the tube.
  [/^base$/, turnedForm([
    [0.93, 0], [0.96, 0.08], [0.96, 0.18], [1, 0.22], [1, 0.56], [0.985, 0.68], [0.94, 0.78], [0.3, 0.86],
    [0.16, 0.9], [0.14, 1],
  ])],
  [/^(heightClutch|tiltKnob)$/, ROUND_DRESSES.knurled],
  [/^(lower|upper)-tube$/, ROUND_DRESSES.bar],
  [/^boom$/, turnedForm([
    [0.85, 0], [1, 0, 0.15], [1, 0.5], [0.96, 0.505], [0.84, 0.51], [0.84, 0.96], [0.7, 0.965], [0.7, 1],
  ])],
  // A spring cradle, open above, on its threaded foot.
  [/^clip$/, plateForm("z", [
    [-0.25, -1], [0.25, -1], [0.25, -0.8], [0.6, -0.7], [1, -0.2], [1, 1], [0.72, 1], [0.72, 0], [0.4, -0.45],
    [-0.4, -0.45], [-0.72, 0], [-0.72, 1], [-1, 1], [-1, -0.2], [-0.6, -0.7], [-0.25, -0.8],
  ], [], { inset: 0.02, run: 0.12 })],
];

/** The parts of a microphone on a desk stand. */
const DESK_STAND: readonly IDetailForm.Row[] = [
  [
    /^rubber$/,
    turnedForm([
      [0.94, 0],
      [0.97, 0.2],
      [0.97, 1],
    ]),
  ],
  [
    /^capsule$/,
    turnedForm([
      [0.4, 0],
      [0.7, 0, 0.2],
      [0.92, 0, 0.45],
      [1, 0, 0.65],
      [1, 0.88],
      [0.92, 0.9],
      [0.92, 0.95],
      [1, 0.97],
      [1, 1],
    ]),
  ],
  [
    /^grille$/,
    ribbedForm(30, WIRES, [
      [0, 0.76, 0.76],
      [0.08, 0.92, 0.96],
      [0.25, 0.95, 1],
      [0.75, 0.95, 1],
      [0.9, 0.86, 0.9],
      [1, 0.68, 0.72],
    ]),
  ],
  [
    /^muteButton$/,
    turnedForm([
      [1, 0],
      [1, 0.6],
      [0.95, 0.85],
      [0.8, 1],
      [0.6, 0.94],
      [0, 0.88],
    ]),
  ],
];

/** The parts of a microphone worn on a lapel. */
const LAVALIER: readonly IDetailForm.Row[] = [
  [
    /^capsule$/,
    turnedForm([
      [0.7, 0],
      [0.95, 0, 0.08],
      [1, 0, 0.3],
      [1, 0.5],
      [0.9, 0.53],
      [0.9, 0.6],
      [1, 0.63],
      [1, 1],
    ]),
  ],
  [/^mount$/, ROUND_DRESSES.bar],
  [/^clipSpring$/, windings(7)],
];

/** The visible parts of each kind of microphone. */
export const MICROPHONE_DRESS = {
  /** A ball of wires with a band round it, over a tapered handle. */
  handheld: [
    [/^grille$/, piecedForm(
      {
        dress: ribbedForm(36, WIRES, [
          [0, 0.16, 0.16], [0.03, 0.31, 0.34], [0.1, 0.56, 0.6], [0.21, 0.78, 0.815], [0.35, 0.92, 0.954],
          [0.5, 0.96, 0.99], [0.65, 0.92, 0.954], [0.79, 0.78, 0.815], [0.9, 0.56, 0.6], [0.97, 0.31, 0.34],
          [1, 0.16, 0.16],
        ]),
        size: [1, 1, 1],
        turn: { z: -90 },
      },
      { dress: ROUND_DRESSES.bar, size: [1, 0.12, 1], turn: { z: -90 } },
    )],
  ],
  boomStand: STAND,
  straightStand: STAND,
  lavalier: LAVALIER,
  deskStand: DESK_STAND,
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

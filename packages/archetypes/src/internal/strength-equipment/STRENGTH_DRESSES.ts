import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import { windings } from "../detail-forms/windings";
import { SEATED_DRESS } from "./SEATED_DRESS";

const { bar, easedRing } = ROUND_DRESSES;

/** Half a ball in shares of its radius, from its pole to its widest. */
const POLE: IDetailForm.Meridian = [
  [0, 0],
  [0.26, 0, 0.034],
  [0.5, 0, 0.134],
  [0.71, 0, 0.294],
  [0.87, 0, 0.5],
  [0.97, 0, 0.75],
  [1, 0, 1],
];

/** A round-ended length of a bent bar whose middle is knurled for the hand. */
const KNURLED_LENGTH: IDetailForm.Dress = turnedForm([
  ...POLE,
  ...Array.from({ length: 12 }, (_, ring): IDetailForm.Meridian<IDetailForm.Length<never>> => [
    [1, sum<never>(0.26, scaled<never>(0.04, ring))], [0.95, sum<never>(0.27, scaled<never>(0.04, ring))], [0.95, sum<never>(0.28, scaled<never>(0.04, ring))], [1, sum<never>(0.29, scaled<never>(0.04, ring))],
  ]).flat(),
  ...[...POLE].reverse().map(([radius, , rise = 0]) => [radius, 1, scaled<never>(-1, rise)] as const),
]);

/** Where the channels round a foam roller begin. */
const CHANNELS = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8] as const;

/** Moulded foam between channels, solid or round the bore that a core stands in. */
const ROLLER: IDetailForm.Dress = {
  type: "finish",
  unit: "x",
  bodies: [{ form: {
    type: "drawn", axis: "y", bored: true,
    stations: [
      { at: 0, scale: 0.94, section: { type: "ellipse", half: [1, 1] } }, { at: [0, 0.06] },
      ...CHANNELS.flatMap((at) => [{ at }, { at: sum<never>(at, 0.01), scale: 0.95 }, { at: sum<never>(at, 0.03), scale: 0.95 }, { at: sum<never>(at, 0.04) }]),
      { at: [1, -0.06] }, { at: 1, scale: 0.94 },
    ],
  } }],
};

/** Sleeves with their plates. */
const LOADED: readonly IDetailForm.Row[] = [
  [/^sleeve-/, APPARATUS_DRESSES.barSleeve],
  [/^discs-/, APPARATUS_DRESSES.loadPlate],
];

/** Which form draws each part of the strength equipment. */
export const STRENGTH_DRESSES = {
  battleRope: [
    [/^bight$/, windings(10, 0.88)],
    [/^handle-/, APPARATUS_DRESSES.grip],
  ],
  curlBar: [[/^(middle|inner-|outer-)/, KNURLED_LENGTH], ...LOADED],
  trapBar: [[/^(handle-|high-)/, KNURLED_LENGTH], ...LOADED],
  floorSlider: [
    [
      /^base$/,
      turnedForm([
        [0.93, 0],
        [0.98, 0.12],
        [1, 0.4],
        [1, 1],
      ]),
    ],
    [
      /^pad$/,
      turnedForm([
        [0.97, 0],
        [0.97, 0.12],
        [1, 0.16],
        [1, 0.45],
        [0.98, 0.66],
        [0.93, 0.82],
        [0.84, 0.92],
        [0.7, 0.98],
        [0.5, 1],
      ]),
    ],
  ],
  foamRoller: [[/^roller$/, ROLLER]],
  landmine: [
    [/^plate$/, APPARATUS_DRESSES.sheetY],
    [/^arm$/, bar],
    [/^tube$/, easedRing],
    [
      /^post$/,
      turnedForm([
        [1, 0],
        [1, 0.14],
        [0.94, 0.17],
        [0.8, 0.17],
        [0.8, 0.68],
        [0.92, 0.68],
        [1, 0.72],
        [1, 0.96],
        [0.95, 1],
      ]),
    ],
  ],
  legPress: [
    ...SEATED_DRESS,
    [/^foot-plate$/, APPARATUS_DRESSES.treadBack],
    [/^pegs$/, APPARATUS_DRESSES.beadedBar],
    [/^discs-/, APPARATUS_DRESSES.loadPlate],
    [
      /^(spine|cross|rail|leg|skid|runner|seat-post|back-post|hold-bar)/,
      APPARATUS_DRESSES.tubeY,
    ],
  ],
  suspensionTrainer: [
    [/^handle-/, APPARATUS_DRESSES.grip],
    [/^loop$/, bar],
  ],
  resistanceBand: [
    [/^handle-/, APPARATUS_DRESSES.grip],
    [/^bend-/, easedRing],
  ],
  weightPlate: [[/^(disc|hub|rim)$/, APPARATUS_DRESSES.loadPlate]],
  wristRoller: [
    [/^middle$/, bar],
    [/^grip-/, APPARATUS_DRESSES.grip],
    [/^clip$/, bar],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

import { APPARATUS_DRESSES as A } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { windings } from "../detail-forms/windings";
import { SEATED_DRESS } from "./SEATED_DRESS";

const { bar, easedRing } = ROUND_DRESSES;

/** Half a ball in shares of its radius, from its pole to its widest. */
const POLE: IDetailForm.Meridian = [
  [0, 0], [0.26, 0, 0.034], [0.5, 0, 0.134], [0.71, 0, 0.294], [0.87, 0, 0.5], [0.97, 0, 0.75], [1, 0, 1],
];

/** A round-ended length of a bent bar whose middle is knurled for the hand. */
const KNURLED_LENGTH: IDetailForm.Dress = turnedForm([
  ...POLE,
  ...Array.from({ length: 12 }, (_, ring): IDetailForm.Meridian => [
    [1, 0.26 + 0.04 * ring], [0.95, 0.27 + 0.04 * ring], [0.95, 0.28 + 0.04 * ring], [1, 0.29 + 0.04 * ring],
  ]).flat(),
  ...[...POLE].reverse().map(([radius, , rise = 0]) => [radius, 1, -rise] as const),
]);

/** Where the channels round a foam roller begin. */
const CHANNELS = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8] as const;

/** Moulded foam between channels. */
const SOLID_ROLLER: IDetailForm.Dress = turnedForm([
  [0.94, 0], [1, 0, 0.06],
  ...CHANNELS.flatMap((at): IDetailForm.Meridian =>
    [[1, at], [0.95, at + 0.01], [0.95, at + 0.03], [1, at + 0.04]]),
  [1, 1, -0.06], [0.94, 1],
]);

/** The same foam round a hollow core that stands in from its ends. */
const BORED_ROLLER: IDetailForm.Dress = ringForm([
  [0.7, 0], [1, 0, 0.3],
  ...CHANNELS.flatMap((at): IDetailForm.Meridian =>
    [[1, at], [0.72, at + 0.01], [0.72, at + 0.03], [1, at + 0.04]]),
  [1, 1, -0.3], [0.7, 1], [0.22, 1], [0.18, 1, -0.1], [0, 1, -0.1], [0, 0, 0.1], [0.18, 0, 0.1], [0.22, 0],
]);

/** Sleeves with their plates. */
const LOADED: readonly IDetailForm.Row[] = [[/^sleeve-/, A.barSleeve], [/^discs-/, A.loadPlate]];

/** Which form draws each part of the strength equipment. */
export const STRENGTH_DRESSES = {
  battleRope: [[/^bight$/, windings(10, 0.88)], [/^handle-/, A.grip]],
  curlBar: [[/^(middle|inner-|outer-)/, KNURLED_LENGTH], ...LOADED],
  trapBar: [[/^(handle-|high-)/, KNURLED_LENGTH], ...LOADED],
  floorSlider: [
    [/^base$/, turnedForm([[0.93, 0], [0.98, 0.12], [1, 0.4], [1, 1]])],
    [/^pad$/, turnedForm([
      [0.97, 0], [0.97, 0.12], [1, 0.16], [1, 0.45], [0.98, 0.66], [0.93, 0.82], [0.84, 0.92], [0.7, 0.98], [0.5, 1],
    ])],
  ],
  foamRoller: [
    [/^roller$/, (cell) => (cell.bore === undefined ? SOLID_ROLLER : BORED_ROLLER)(cell)],
  ],
  landmine: [[/^plate$/, A.sheetY], [/^arm$/, bar], [/^tube$/, easedRing]],
  legPress: [
    ...SEATED_DRESS, [/^foot-plate$/, A.treadBack], [/^pegs$/, A.beadedBar], [/^discs-/, A.loadPlate],
    [/^(spine|cross|rail|leg|skid|runner|seat-post|back-post|hold-bar)/, A.tubeY],
  ],
  suspensionTrainer: [[/^handle-/, A.grip], [/^loop$/, bar]],
  tubeBand: [[/^handle-/, A.grip]],
  weightPlate: [[/^(disc|hub|rim)$/, A.loadPlate]],
  wristRoller: [[/^middle$/, bar], [/^grip-/, A.grip], [/^clip$/, bar]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

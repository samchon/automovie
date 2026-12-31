import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

const { bar } = ROUND_DRESSES;

/** Cord wound round a rope's end, told from the end inward over so many radii. */
const WHIPPED: IDetailForm.Meridian = [
  [0.8, 0],
  [0.94, 0, 0.08],
  [0.94, 0, 0.5],
  [1, 0, 0.55],
  [1, 0, 1.1],
  [0.95, 0, 1.15],
  [1, 0, 1.2],
  [1, 0, 1.75],
  [0.95, 0, 1.8],
  [1, 0, 1.85],
  [1, 0, 2.4],
  [0.96, 0, 2.5],
];

/** Which form draws each part of the apparatus that hangs or is hung from. */
export const SUSPENDED_DRESSES = {
  climbingRope: [[/^rope$/, turnedForm([
    ...WHIPPED,
    ...[...WHIPPED].reverse().map(([radius, , rise = 0]) => [radius, 1, -rise] as const),
  ])]],
  parallelBars: [
    [/^bar-/, APPARATUS_DRESSES.beadedBar], [/^girder-/, APPARATUS_DRESSES.tubeZ], [/^(foot|crossbar)-/, APPARATUS_DRESSES.tubeX], [/^upright-/, ROUND_DRESSES.telescope],
  ],
  ring: [
    /** The canvas is drawn over the edge of the deck and hangs as an apron. */
    [/^platform$/, edgedForm("y", "y", 0.12, [
      [0, 0.03], [0.02, 0], [0.86, 0], [0.88, 0.02], [0.9, 0.02], [0.92, 0], [0.96, 0], [0.99, 0.01], [1, 0.04],
    ])],
    [/Post$/, APPARATUS_DRESSES.cappedPost], [/Tie\d+$/, bar],
    /** A turnbuckle holds either end of the padded rope. */
    [/Rope\d+$/, turnedForm([
      [0.45, 0], [0.45, 0.02], [0.9, 0.025], [1, 0.03], [1, 0.97], [0.9, 0.975], [0.45, 0.98], [0.45, 1],
    ])],
  ],
  stillRings: [
    // The wall of the wooden hoop is a grip diameter. Give its section a shallow
    // flat on the inside and round the shoulders into the outside of the grip.
    [/-ring$/, ringForm([
      [0.5, 0], [0.695, 0.038], [0.854, 0.146], [0.962, 0.305], [1, 0.5],
      [0.962, 0.695], [0.854, 0.854], [0.695, 0.962], [0.5, 1],
      [0.305, 0.962], [0.146, 0.854], [0.035, 0.69], [0, 0.57], [0, 0.43],
      [0.035, 0.31], [0.146, 0.146], [0.305, 0.038],
    ], "square"), "any"],
    [/^beam$/, APPARATUS_DRESSES.tubeX], [/-post$/, APPARATUS_DRESSES.tubeY], [/-foot$/, APPARATUS_DRESSES.boltedY], [/-brace-/, bar], [/-cable$/, bar], [/-strap$/, APPARATUS_DRESSES.sheetZ],
  ],
  unevenBars: [[/^foot-/, APPARATUS_DRESSES.boltedY], [/-post-/, ROUND_DRESSES.telescope]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

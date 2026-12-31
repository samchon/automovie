import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/**
 * The shaft of a weightlifting bar as shares of its 1.31 m between the sleeves: a knurl of
 * 120 mm in the middle, one of 445 mm on either side and in each of these a smooth ring,
 * the two rings 910 mm apart.
 */
const HALF_SHAFT: IDetailForm.Meridian = [
  [1, 0],
  [1, 0.1503],
  [0.95, 0.1507],
  [0.95, 0.1553],
  [1, 0.1557],
  [1, 0.3399],
  [0.95, 0.3403],
  [0.95, 0.4538],
  [1, 0.4542],
];
const SHAFT: IDetailForm.Dress = turnedForm([
  ...HALF_SHAFT,
  ...[...HALF_SHAFT].reverse().map(([radius, height]) => [radius, difference<never>(1, height)] as const),
]);

/** A ball with a flat, raised face in front and behind for its weight. */
const BELL: IDetailForm.Dress = piecedForm(
  {
    dress: turnedForm([
      [0, 0],
      [0.26, 0, 0.034],
      [0.5, 0, 0.134],
      [0.71, 0, 0.294],
      [0.87, 0, 0.5],
      [0.97, 0, 0.75],
      [1, 0.5],
      [0.97, 1, -0.75],
      [0.87, 1, -0.5],
      [0.71, 1, -0.294],
      [0.5, 1, -0.134],
      [0.26, 1, -0.034],
      [0, 1],
    ]),
    size: [1, 1, 1],
  },
  { dress: ROUND_DRESSES.bar, size: [0.56, 0.96, 0.56], turn: { x: 90 } },
);

/** The grip of a dumbbell: a knurl with a swell under the palm and a collar at each head. */
const DUMBBELL_GRIP: IDetailForm.Dress = turnedForm([
  [1, 0], [1, 0.05], [0.86, 0.08],
  ...Array.from({ length: 16 }, (_, ring) => {
    const at = sum<never>(0.1, scaled<never>(0.05, ring));
    const middle = sum<never>(at, 0.025);
    const swell = sum<never>(0.9, scaled<never>(
      scaled<never>(0.32, middle), difference<never>(1, middle),
    ));
    return [
      [difference<never>(swell, 0.05), at],
      [swell, sum<never>(at, 0.012)],
      [swell, sum<never>(at, 0.038)],
    ] as const;
  }).flat(),
  [0.86, 0.92], [1, 0.95], [1, 1],
]);

/** Which form draws each part of a bar, a bell, a bench and a rack. */
export const LOAD_DRESSES = {
  barbell: [[/^shaft$/, SHAFT],[/^sleeve-/, APPARATUS_DRESSES.barSleeve], [/^discs-/, APPARATUS_DRESSES.loadPlate]],
  // The heads have cut edges.
  dumbbell: [[/^handle$/, DUMBBELL_GRIP], [/^head-/, turnedForm([[0.88, 0], [1, 0, 0.12], [1, 1, -0.12], [0.88, 1]])]],
  kettlebell: [
    [/^body$/, BELL], [/^handle$/, ROUND_DRESSES.bar],
    // Full stock at the hand, a narrow neck and a flare into the casting.
    [/^horn-/, turnedForm([
      [0.93, 0], [1, 0.035], [1, 0.29], [0.97, 0.36], [0.96, 0.42], [0.97, 0.47], [1, 0.54], [1, 1],
    ])],
  ],
  bench: [
    // A flat rubber sole under the cast taper and its mounting flange.
    [/^leg-/, turnedForm([
      [0.96, 0], [1, 0.008], [1, 0.047], [0.98, 0.052], [0.79, 0.052],
      [0.75, 0.065], [0.85, 0.9], [0.92, 0.95], [1, 0.96], [1, 1],
    ])],
    [/pad$/, APPARATUS_DRESSES.cushionY], [/^(foot-front|foot-rear|yoke)$/, APPARATUS_DRESSES.tubeX], [/^(spine|arm-)/, APPARATUS_DRESSES.tubeZ],
    [/^(post|riser-)/, APPARATUS_DRESSES.tubeY], [/^axle-/, APPARATUS_DRESSES.beadedBar], [/^roller$/, APPARATUS_DRESSES.foam], [/^roller-post$/, ROUND_DRESSES.bar],
  ],
  rack: [
    // Bored uprights of square tube with rolled edges.
    [/^upright-/, workedEdge("z", [
      [0, 0.14], [0.03, 0.06], [0.07, 0.02], [0.14, 0], [0.86, 0], [0.93, 0.02], [0.97, 0.06], [1, 0.14],
    ])],
    [/^foot-/, APPARATUS_DRESSES.tubeZ], [/^hook-/, APPARATUS_DRESSES.sheetY], [/^safety-/, roundedBox(0.15)], [/^tie$/, APPARATUS_DRESSES.tubeX],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;

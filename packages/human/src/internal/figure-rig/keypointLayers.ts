import type { IAutoMovieLandmarkSet } from "@automovie/interface";

import { FIGURE_DIGITS } from "./FIGURE_DIGITS";
import { FIGURE_SIDES } from "./FIGURE_SIDES";
import { KEYPOINT_COLORS } from "./KEYPOINT_COLORS";
import { KEYPOINT_LIMBS } from "./KEYPOINT_LIMBS";
import { KEYPOINT_TOES } from "./KEYPOINT_TOES";

type Shape = IAutoMovieLandmarkSet.IShape;

/** Sizes in pixels, whatever the height of the picture. */
const LIMB_WIDTH: number = 8;
const DISC_RADIUS: number = 4;
const HAND_WIDTH: number = 2;

const RED: IAutoMovieLandmarkSet.IColor = [1, 0, 0];
const HAND_COLORS = Array.from({ length: 4 * FIGURE_DIGITS.length }, (_, edge) =>
  hue(edge / (4 * FIGURE_DIGITS.length)));

/**
 * What the picture of a person shows: each limb as an ellipse, then the discs that cap the
 * limbs, then both hands.
 *
 * @param toes Whether the limbs from the ankles to the toes are drawn too.
 *
 * @reference [DWPose](https://github.com/IDEA-Research/DWPose): how it draws a body and a
 *   hand
 */
export function keypointLayers(toes: boolean): IAutoMovieLandmarkSet["layers"] {
  const feet: typeof KEYPOINT_TOES = toes ? KEYPOINT_TOES : [];
  const limb = (
    from: string,
    to: string,
    color: IAutoMovieLandmarkSet.IColor,
  ): Shape =>
    ({ type: "ellipse", from, to, width: LIMB_WIDTH, color });
  const disc = (at: string, color: IAutoMovieLandmarkSet.IColor): Shape =>
    ({ type: "disc", at, radius: DISC_RADIUS, color });
  return [
    [
      ...KEYPOINT_LIMBS.map(([from, to], index) => limb(`body.${from}`, `body.${to}`, KEYPOINT_COLORS[index]!)),
      ...feet.map(({ ankle, limb: color }, index) => limb(`body.${ankle}`, `toe.${index}`, color)),
    ],
    [
      ...KEYPOINT_COLORS.map((color, index) => disc(`body.${index}`, color)),
      ...feet.map(({ disc: color }, index) => disc(`toe.${index}`, color)),
    ],
    FIGURE_SIDES.flatMap((side) => {
      const count: number = 4 * FIGURE_DIGITS.length;
      return [
        ...Array.from({ length: count }, (_, edge): Shape => ({
          type: "line",
          // The first of the four edges of a digit begins at the wrist.
          from: `${side}Hand.${edge % 4 === 0 ? 0 : edge}`, to: `${side}Hand.${edge + 1}`,
          width: HAND_WIDTH, color: [...HAND_COLORS[edge]!],
        })),
        ...Array.from({ length: count + 1 }, (_, point) => disc(`${side}Hand.${point}`, RED)),
      ];
    }),
  ];
}

/** The full colour at a share of the wheel that begins at red and runs over green to blue. */
function hue(share: number): IAutoMovieLandmarkSet.IColor {
  const sector: number = share * 6;
  const channel = (centre: number): number => {
    const away: number = Math.abs(sector - centre);
    return Math.min(1, Math.max(0, 2 - Math.min(away, 6 - away)));
  };
  return [channel(0), channel(2), channel(4)];
}

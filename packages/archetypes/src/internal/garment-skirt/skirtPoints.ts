import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import { thirdBetween } from "../garment-pattern/thirdBetween";
import { waistDart } from "../garment-pattern/waistDart";

/**
 * The construction points of one quarter of a skirt.
 *
 * Both curves of the side stand upright at the hip. The curve below the hip is
 * walked from the hem, because its direction is given at that end. The points read
 * the figures of `skirtTop`, and those of a dart are found only while its intake is
 * positive.
 *
 * One direction does not fix a curve. So each of the two states the `guess` from which it
 * is found, and that place along the chord decides its shape.
 *
 * @param bows Those two places, the source's own unless the author states others.
 * @param length Waist to hem.
 * @param sign The side of the chart the quarter lies on.
 * @reference maria-korosteleva/GarmentCode `d449629979` (MIT), `assets/garment_programs/skirt_paneled.py`,
 *   `FittedSkirtPanel`: the points, by the lines that the steps name.
 * @reference maria-korosteleva/GarmentCode `d449629979` (MIT), `pygarment/garmentcode/edge_factory.py`,
 *   `curve_from_tangents`: both curves of the side, from the same starting guesses.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/penelope/src/shape.mjs`,
 *   `BuildMainShape`: how far the side's corner stands above the centre's.
 */
export function skirtPoints(
  bows: Skirt.IBlock["side"],
  length: number,
  face: "front" | "back",
  side: "left" | "right",
  sign: 1 | -1,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const figure = (name: string): string => `${face}.${side}.${name}`;
  // A right angle turned toward the quarter's side of the chart.
  const across: number = 90 * sign;
  const darted: IAutoMovieGarmentDeclaration.IPresence = {
    figure: figure("intake"),
    positive: true,
  };
  const whole: IAutoMovieGarmentDeclaration.IPresence = {
    figure: figure("intake"),
    positive: false,
  };
  return [
    // 142 and 174, the hem's width of 120 and its tilt of 136.
    {
      type: "point",
      id: `${side}.hem`,
      x: share(figure("low"), sign),
      y: { at: -length, plus: { [figure("tilt")]: -sign } },
    },
    // 148 and 155.
    {
      type: "point",
      id: `${side}.seat`,
      x: share(figure("hipArc"), sign),
      y: share("hipDrop", -1),
    },
    // The side's corner stands above the centre's by `waistToSeat * 0.0615 *
    // sideFactor` (0.97), and its unknown moves it along the waist until the
    // curve, less its dart, is the eased quarter waist.
    {
      type: "point",
      id: `${side}.waist`,
      x: {
        at: 0,
        plus: {
          [figure("hipArc")]: sign,
          [figure("run")]: -sign,
          [figure("waist")]: sign,
        },
      },
      y: { at: 0, plus: { [`${face}.rise`]: 1, raise: 1 } },
    },
    // 156-157, which leaves the hip upright for the waist.
    {
      type: "tangent",
      id: `${side}.above`,
      from: `${side}.seat`,
      to: `${side}.waist`,
      start: 90,
      guess: [bows.above, 0],
    },
    ...dartPoints(face, side, sign, darted),
    // `lWaistCP`: level, `seat / 12` of the whole girth, which is the quarter's
    // hip over 3. A dart splits the curve, and each of the two takes handles a
    // third of its own length, as `constructDart` of `designs/bibi/src/front.mjs`
    // draws them.
    {
      type: "shift",
      id: `${side}.waistInHandle`,
      when: darted,
      from: "centre",
      degrees: sign === 1 ? 0 : 180,
      length: thirdBetween("centre", `${side}.dartMouthIn`),
    },
    {
      type: "shift",
      id: `${side}.waistInHandle`,
      when: whole,
      from: "centre",
      degrees: sign === 1 ? 0 : 180,
      length: share(figure("hipArc"), 1 / 3),
    },
    // `rWaistCPleft`: `waist / 16` of the whole girth long, square to the side
    // seam's tangent, which leaves the corner toward the curve of the seam.
    {
      type: "toward",
      id: `${side}.waistOutAim`,
      when: darted,
      from: `${side}.waist`,
      to: `${side}.above`,
      length: thirdBetween(`${side}.waist`, `${side}.dartMouthOut`),
    },
    {
      type: "toward",
      id: `${side}.waistOutAim`,
      when: whole,
      from: `${side}.waist`,
      to: `${side}.above`,
      length: share(figure("waistArc"), 0.25),
    },
    {
      type: "rotate",
      id: `${side}.waistOutHandle`,
      point: `${side}.waistOutAim`,
      about: `${side}.waist`,
      degrees: -across,
    },
    // 149-151, which reaches the hip upright from the hem.
    {
      type: "tangent",
      id: `${side}.below`,
      from: `${side}.hem`,
      to: `${side}.seat`,
      end: 90,
      guess: [bows.below, 0],
    },
  ];
}

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

/**
 * The waist curve without the dart of a quarter, and the dart that `waistDart` sets into it,
 * half the intake to each side of its middle by arc length.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/bibi/src/front.mjs`,
 *   `constructDart`: the places on the path by `shiftAlong`, here from the centre.
 */
function dartPoints(
  face: "front" | "back",
  side: "left" | "right",
  sign: 1 | -1,
  when: IAutoMovieGarmentDeclaration.IPresence,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const figure = (name: string): string => `${face}.${side}.${name}`;
  // A right angle turned toward the quarter's side of the chart.
  const across: number = 90 * sign;
  const mouth = (sideways: 1 | -1): Coordinate => ({
    at: 0,
    plus: { [figure("centre")]: 1, [figure("intake")]: sideways / 2 },
  });
  return [
    {
      type: "shift",
      id: `${side}.waistInWhole`,
      when,
      from: "centre",
      degrees: sign === 1 ? 0 : 180,
      length: share(figure("hipArc"), 1 / 3),
    },
    {
      type: "toward",
      id: `${side}.waistOutWholeAim`,
      when,
      from: `${side}.waist`,
      to: `${side}.above`,
      length: share(figure("waistArc"), 0.25),
    },
    {
      type: "rotate",
      id: `${side}.waistOutWhole`,
      when,
      point: `${side}.waistOutWholeAim`,
      about: `${side}.waist`,
      degrees: -across,
    },
    ...waistDart({
      name: (id) => `${side}.${id}`,
      turn: sign,
      when,
      curve: {
        from: "centre",
        bend: [`${side}.waistInWhole`, `${side}.waistOutWhole`],
        to: `${side}.waist`,
      },
      mouth: { inner: mouth(-1), outer: mouth(1) },
      depth: share(figure("depth"), 1),
    }),
  ];
}

/** A share of a declared figure. */
function share(figure: string, times: number): Coordinate {
  return { at: 0, plus: { [figure]: times } };
}

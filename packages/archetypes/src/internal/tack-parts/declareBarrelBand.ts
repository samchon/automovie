import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { measureBarrelBend } from "./measureBarrelBend";

type Measure = IStandingBodies.Measure;

/**
 * A strap or a pad that lies on the barrel from the back down either side, drawn only.
 *
 * It follows the barrel's outline exactly, as bent and flat pieces of one thickness.
 *
 * @param name What each piece's name begins with.
 * @param along The middle of its width ahead of the trunk's middle.
 * @param from Where it begins on each side, 0 on the back, 90 at the flank and 180 under the
 *   belly.
 * @param to Where it ends.
 */
export function declareBarrelBand(
  figure: Pick<IQuadrupedFigure, "barrel">,
  {
    name,
    along,
    from,
    to,
    width,
    thickness,
    material = "leather",
  }: {
    readonly name: string;
    readonly along: Measure;
    readonly from: number;
    readonly to: number;
    readonly width: Measure;
    readonly thickness: Measure;
    readonly material?: string;
  },
): Readonly<Record<string, IStandingBodies.IWeighed>> {
  const { axis } = figure.barrel;
  const { beside, radius, upright, level } = measureBarrelBend(figure);
  const looks = { material, weight: { type: "drawing" } } as const;
  const outer: Measure = M.plus(radius, thickness);
  const middle: Measure = M.plus(radius, M.times(0.5, thickness));
  const solids: Record<string, IStandingBodies.IWeighed> = {};
  const bent = (
    key: string,
    [least, most]: readonly [number, number],
    x: Measure,
    y: Measure,
  ): void => {
    if (least >= most) return;
    solids[`${name}/${key}`] = {
      shape: {
        type: "tube",
        stations: [-0.5, 0.5].map((end) => ({
          y: M.times(end, width),
          outer,
          inner: radius,
        })),
        arc: { from: least, to: most },
      },
      at: [x, y, along],
      // The arc runs from the left over the belly to the right.
      turn: PART_FRAMES.Y_TO_POS_Z,
      ...looks,
    };
  };
  const flat = (key: string, size: readonly [Measure, Measure], at: readonly [Measure, Measure]): void => {
    solids[`${name}/${key}`] = {
      shape: { type: "box", width: size[0], height: size[1], depth: width },
      at: [at[0], at[1], along],
      ...looks,
    };
  };
  const [high, low] = [Math.min(to, 90), Math.max(from, 90)];
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: Measure = M.times(sign, beside);
    const arc = (least: number, most: number): readonly [number, number] =>
      sign > 0 ? [least - 90, most - 90] : [270 - most, 270 - least];
    bent(`${side}Upper`, arc(from, high), x, M.plus(axis, upright));
    bent(`${side}Lower`, arc(low, to), x, M.less(axis, upright));
    if (upright !== 0 && from <= 90 && to > 90)
      flat(`${side}Flank`, [thickness, M.times(2, upright)], [M.times(sign, middle), axis]);
  }
  if (level !== 0) {
    if (from === 0)
      flat("back", [M.times(2, level), thickness], [0, M.plus(axis, middle)]);
    if (to === 180)
      flat("belly", [M.times(2, level), thickness], [0, M.less(axis, middle)]);
  }
  return solids;
}

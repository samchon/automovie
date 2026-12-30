import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { measureBarrelBend } from "./measureBarrelBend";

type Measure = IStandingBodies.Measure;
type Band = NonNullable<IStandingBodies.IBody["solidGroups"]>[number];

/**
 * A strap or a pad that lies on the barrel from the back down either side, drawn only.
 *
 * It follows the barrel's outline exactly, as bent and flat pieces of one thickness.
 *
 * @param name What each piece's name begins with.
 * @param along The middle of its width ahead of the trunk's middle.
 * @param course From back to flank, flank to belly, or a stated angle above the flank to the belly.
 */
export function declareBarrelBand(
  figure: Pick<IQuadrupedFigure, "barrel">,
  {
    name,
    along,
    course,
    width,
    thickness,
    material = "leather",
  }: {
    readonly name: string;
    readonly along: Measure;
    readonly course: "back" | "belly" | { readonly aboveFlank: number };
    readonly width: Measure;
    readonly thickness: Measure;
    readonly material?: string;
  },
): readonly Band[] {
  const { axis, deep, wide } = figure.barrel;
  const { beside, radius, upright, level } = measureBarrelBend(figure);
  const looks = { material, weight: { type: "drawing" } } as const;
  const outer: Measure = M.plus(radius, thickness);
  const middle: Measure = M.plus(radius, M.times(0.5, thickness));
  const groups: Band[] = [];
  const add = (key: string, solid: IStandingBodies.IWeighed, enabled?: Band["enabled"]): void => {
    groups.push({
      count: { name, value: 1, least: 1, reason: "One band follows the barrel section." },
      index: "band",
      enabled,
      solids: { [`${name}/${key}`]: solid },
    });
  };
  const bent = (
    key: string,
    [least, most]: readonly [Measure, Measure],
    x: Measure,
    y: Measure,
    enabled?: Band["enabled"],
  ): void => {
    add(key, {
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
    }, enabled);
  };
  const flat = (
    key: string,
    size: readonly [Measure, Measure],
    at: readonly [Measure, Measure],
    enabled: Band["enabled"],
  ): void => {
    add(key, {
      shape: { type: "box", width: size[0], height: size[1], depth: width },
      at: [at[0], at[1], along],
      ...looks,
    }, enabled);
  };
  const start = typeof course === "object" ? M.less(90, course.aboveFlank) : 90;
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: Measure = M.times(sign, beside);
    const arc = (least: Measure, most: Measure): readonly [Measure, Measure] =>
      sign > 0
        ? [M.less(least, 90), M.less(most, 90)]
        : [M.less(270, most), M.less(270, least)];
    if (course === "back") {
      bent(`${side}Upper`, arc(0, 90), x, M.plus(axis, upright));
    } else {
      if (course !== "belly")
        bent(`${side}Upper`, arc(start, 90), x, M.plus(axis, upright),
          { operator: ">", left: course.aboveFlank, right: 0 });
      bent(`${side}Lower`, arc(M.most(start, 90), 180), x, M.less(axis, upright));
      flat(`${side}Flank`, [thickness, M.times(2, upright)], [M.times(sign, middle), axis], deep);
    }
  }
  if (course === "back")
    flat("back", [M.times(2, level), thickness], [0, M.plus(axis, middle)], wide);
  else
    flat("belly", [M.times(2, level), thickness], [0, M.less(axis, middle)], wide);
  return groups;
}

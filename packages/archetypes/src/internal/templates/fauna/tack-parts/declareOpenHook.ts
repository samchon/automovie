import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";

type Point = IStandingBodies.Point;

/**
 * An open U hook of three round steel bars, its mouth up and its bars one behind the other,
 * with the link that holds it.
 *
 * @param name What each bar's name begins with.
 * @param held Where the link leaves the frame, along the model's axes.
 * @param middle Middle of the hook's lower bar, in the same coordinates.
 * @param place Tells a point of these coordinates in those of the bone that bears the hook.
 * @returns The bars, and the middle of the bearing face on the lower bar.
 */
export function declareOpenHook(
  name: string,
  { radius, opening, depth }: Readonly<Record<"radius" | "opening" | "depth", IStandingBodies.Measure>>,
  held: Point,
  middle: Point,
  place: (point: Point) => Point = (point) => point,
): {
  readonly solids: Readonly<Record<string, IStandingBodies.IWeighed>>;
  readonly face: Point;
} {
  /** From the lower bar's middle to the axis of an upright. */
  const half = MEASURE.plus(MEASURE.times(0.5, opening), radius);
  const rear = MEASURE.times(-1, half);
  const top = MEASURE.plus(radius, depth);
  const from = (up: IStandingBodies.Measure, ahead: IStandingBodies.Measure): Point => [
    middle[0],
    MEASURE.plus(middle[1], up),
    MEASURE.plus(middle[2], ahead),
  ];
  const bar = (start: Point, end: Point): IStandingBodies.IWeighed => ({
    ...strutBetween(place(start), place(end), radius),
    material: "steel",
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.steel },
  });
  return {
    solids: {
      [`${name}Link`]: bar(held, middle),
      [`${name}Foot`]: bar(from(0, rear), from(0, half)),
      [`${name}Back`]: bar(from(0, rear), from(top, rear)),
      [`${name}Front`]: bar(from(0, half), from(top, half)),
    },
    face: place(from(radius, 0)),
  };
}

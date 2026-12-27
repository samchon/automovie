import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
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
  { radius, opening, depth }: Readonly<AutoMovieArchetypeQuadrupedEquipment.IHook>,
  held: Point,
  middle: Point,
  place: (point: Point) => Point = (point) => point,
): {
  readonly solids: Readonly<Record<string, IStandingBodies.IWeighed>>;
  readonly face: Point;
} {
  /** From the lower bar's middle to the axis of an upright. */
  const half: number = opening / 2 + radius;
  const from = (up: number, ahead: number): Point => [
    middle[0],
    M.plus(middle[1], up),
    M.plus(middle[2], ahead),
  ];
  const bar = (start: Point, end: Point): IStandingBodies.IWeighed => ({
    ...strutBetween(place(start), place(end), radius),
    material: "steel",
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.steel },
  });
  return {
    solids: {
      [`${name}Link`]: bar(held, middle),
      [`${name}Foot`]: bar(from(0, -half), from(0, half)),
      [`${name}Back`]: bar(from(0, -half), from(radius + depth, -half)),
      [`${name}Front`]: bar(from(0, half), from(radius + depth, half)),
    },
    face: place(from(radius, 0)),
  };
}

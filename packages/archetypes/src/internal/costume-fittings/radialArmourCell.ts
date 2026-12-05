import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IArmourProfileCell } from "./IArmourProfileCell";

import { distanceArmourCell } from "./distanceArmourCell";

/**
 * A radial wall between one planar outer face and a parallel inner face.
 * Parameter cavity: A fitted spherical/circular cavity's exact minimum plane
 * distance; absent for an inward plate offset.
 * Parameter course: Radial faces may scale all coordinates; axial faces preserve
 * Y endpoints. A lattice is already placed at cavity+wall and shares one
 * global inner ratio.
 * Parameter minimum: The entire unfitted course's least positive face support;
 * its shared homothety makes wall a minimum authored normal gauge, not a
 * uniform specimen measurement.
 */
export function radialArmourCell(
  id: string,
  outer: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
  wall: number,
  cavity?: number,
  course: "radial" | "axis" | "lattice" = "radial",
  minimum?: number,
): IArmourProfileCell {
  const support: number = distanceArmourCell(outer, centre);
  const outward: number =
    cavity === undefined || course === "lattice"
      ? 1
      : (cavity + wall) / support;
  const factor: number =
    cavity === undefined
      ? 1 - wall / (minimum ?? support)
      : course === "lattice"
        ? cavity / (cavity + wall)
        : cavity / (support * outward);
  if (factor <= 0 || factor >= 1 || wall <= 0)
    throw new RangeError(
      `Armour ${id} cannot retain its cavity inside the actual wall`,
    );
  return {
    id,
    points: [
      ...outer.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 =>
          scale(point, outward),
      ),
      ...outer.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 =>
          scale(point, outward * factor),
      ),
    ],
  };

  /**
   * The axial course's independently measured segment length never scales.
   */
  function scale(
    point: IAutoMovieVector3,
    factorValue: number,
  ): IAutoMovieVector3 {
    const moved: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(point, centre),
        factorValue,
      ),
    );
    return course === "axis" ? { ...moved, y: point.y } : moved;
  }
}

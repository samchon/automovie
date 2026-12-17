import type { GarmentCoordinateReader } from "./GarmentCoordinateReader";

/** Read coordinates where the unknowns have the given values. */
export function readGarmentCoordinate(
  unknowns: Readonly<Record<string, number>>,
): GarmentCoordinateReader {
  return (coordinate) => {
    if (typeof coordinate === "number") return coordinate;
    let sum: number = coordinate.at;
    for (const [id, share] of Object.entries(coordinate.plus))
      sum += share * (unknowns[id] ?? NaN);
    return sum;
  };
}

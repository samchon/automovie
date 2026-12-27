import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Points at which the lines between the rows of a tube cross a plane. */
export function cutHumanArmRows(rows: readonly (readonly AutoMovieVector3Tuple[])[], centre: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple): AutoMovieVector3Tuple[] {
  return rows.slice(1).flatMap((row, i) => row.flatMap((b, j): AutoMovieVector3Tuple[] => {
    const a: AutoMovieVector3Tuple | undefined = rows[i]![j];
    if (!a) return [];
    const [low, high]: [number, number] = [V.dot(V.sub(a, centre), axis), V.dot(V.sub(b, centre), axis)];
    return low < 0 === high < 0 ? [] : [V.add(a, V.scale(V.sub(b, a), low / (low - high)))];
  }));
}

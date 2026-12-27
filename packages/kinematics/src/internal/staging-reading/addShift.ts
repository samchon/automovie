import type { IAutoMovieVector3 } from "@automovie/interface";

/** Add a shift by axis to a place. An axis that is not stated adds nothing. */
export function addShift(
  { x, y, z }: IAutoMovieVector3,
  shift: Readonly<Partial<IAutoMovieVector3>>,
): IAutoMovieVector3 {
  return {
    x: x + (shift.x ?? 0),
    y: y + (shift.y ?? 0),
    z: z + (shift.z ?? 0),
  };
}

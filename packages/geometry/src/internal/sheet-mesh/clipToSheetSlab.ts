import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, cross, dot, subtract } from "../vectors/vector3";
import type { ISheetForm } from "./ISheetForm";

/** Clip a convex polygon to the slab within `room` metres of the middle plane of a sheet form. */
export function clipToSheetSlab(
  {
    origin,
    along,
    across,
  }: Pick<ISheetForm, "origin" | "along" | "across">,
  shape: readonly IAutoMovieVector3[],
  room: number,
): readonly IAutoMovieVector3[] {
  const out: IAutoMovieVector3 = cross(across, along);
  return [1, -1].reduce<readonly IAutoMovieVector3[]>(
    (
      left: readonly IAutoMovieVector3[],
      side: number,
    ): readonly IAutoMovieVector3[] => {
      const inside = (point: IAutoMovieVector3): number =>
        room - side * dot(out, subtract(point, origin));
      return left.flatMap(
        (
          from: IAutoMovieVector3,
          index: number,
        ): readonly IAutoMovieVector3[] => {
          const to: IAutoMovieVector3 = left[(index + 1) % left.length]!;
          const a: number = inside(from);
          const b: number = inside(to);
          const kept: readonly IAutoMovieVector3[] = a >= 0 ? [from] : [];
          return a * b < 0
            ? [...kept, addScaled(from, subtract(to, from), a / (a - b))]
            : kept;
        },
      );
    },
    shape,
  );
}

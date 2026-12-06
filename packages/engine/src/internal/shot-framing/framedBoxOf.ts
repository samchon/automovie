import type {
  IAutoMovieFramedBox,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

export function framedBoxOf(box: IAutoMovieSubjectBox): IAutoMovieFramedBox {
  // A coordinate difference can overflow only past half the largest double;
  // the halves are then subtracted instead.
  const extent: number = Math.max(
    Math.abs(box.min.x),
    Math.abs(box.max.x),
    Math.abs(box.min.z),
    Math.abs(box.max.z),
  );
  const halfDiagonal: number =
    extent > Number.MAX_VALUE / 2
      ? Math.hypot(
          box.max.x / 2 - box.min.x / 2,
          box.max.z / 2 - box.min.z / 2,
        )
      : Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
  return {
    base: {
      x: AutoMovieEngineMath.midpoint(box.min.x, box.max.x),
      y: box.min.y,
      z: AutoMovieEngineMath.midpoint(box.min.z, box.max.z),
    },
    height: box.max.y - box.min.y,
    radius: halfDiagonal,
  };
}

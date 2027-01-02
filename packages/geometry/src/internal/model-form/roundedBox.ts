import type {
  IAutoMovieBoxShape,
  IAutoMovieModelEdge,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";
import { edgeRows } from "./edgeRows";

/**
 * The convex solid of a box whose edges are rounded: each corner is an eighth of a ball,
 * divided as the edges are, and flat faces and edges span what lies between.
 *
 * @param edge Its radius is less than half of the least side.
 */
export function roundedBox(
  { width, height, depth }: IAutoMovieBoxShape,
  edge: IAutoMovieModelEdge,
  moments: boolean = true,
): IModelForm {
  const { radius } = edge;
  const [x, y, z] = [width / 2, height / 2, depth / 2];
  const corner: IAutoMovieVector3[] = edgeRows(edge).flatMap((
    { first: down, second },
    row,
  ) =>
    Array.from({ length: row + 1 }, (_, step): IAutoMovieVector3 => {
      // The first and the last of a row lie on two edges, whose rows they share.
      const out: number = radius - second;
      if (step === 0) return { x: x - second, y: y - down, z: z - radius };
      if (step === row) return { x: x - radius, y: y - down, z: z - second };
      const angle: number = (step / row) * (Math.PI / 2);
      return {
        x: x - radius + out * cosBinary64(angle),
        y: y - down,
        z: z - radius + out * sinBinary64(angle),
      };
    }));
  return convexForm(
    [1, -1].flatMap((across) =>
      [1, -1].flatMap((up) =>
        [1, -1].flatMap((deep) =>
          corner.map((point) => ({
            x: across * point.x,
            y: up * point.y,
            z: deep * point.z,
          })),
        ),
      ),
    ),
    moments,
  );
}

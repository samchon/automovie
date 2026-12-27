import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { ellipseAxes } from "../model-form/ellipseAxes";
import { outlinePoints } from "../model-form/outlinePoints";
import type { INetRing } from "./INetRing";

/** Read a ring, and one whole ellipse by its own formula and not by the edges it is drawn with. */
export function netRing(
  outline: readonly IAutoMovieModelOutlinePoint[],
): INetRing {
  const points: readonly IAutoMovieVector2[] = outlinePoints(outline);
  const arc: IAutoMovieModelOutlinePoint | undefined = outline[0];
  if (
    outline.length === 1 &&
    arc &&
    "center" in arc &&
    Math.abs(arc.to - arc.from) === 360
  )
    return { points, ...ellipse(arc.center, ellipseAxes(arc)) };
  return {
    points,
    span: (normal) => {
      const reaches: readonly number[] = points.map((p) => normal.x * p.x + normal.y * p.y);
      return [reaches.reduce((a, b) => Math.min(a, b)), reaches.reduce((a, b) => Math.max(a, b))];
    },
    cut: (normal, at) => points.flatMap((b, i): IAutoMovieVector2[] => {
      const a: IAutoMovieVector2 = points.at(i - 1)!;
      const from: number = normal.x * a.x + normal.y * a.y;
      const to: number = normal.x * b.x + normal.y * b.y;
      // A corner on the line counts by the side of the edge that rises from it.
      if ((from <= at) === (to <= at)) return [];
      const share: number = (at - from) / (to - from);
      return [{ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share }];
    }),
  };
}

/** An ellipse is the unit circle stretched along X and Y, which leaves a line a line. */
function ellipse(
  center: IAutoMovieVector2,
  radii: IAutoMovieVector2,
): Pick<INetRing, "span" | "cut"> {
  const read = (normal: IAutoMovieVector2) => {
    const x: number = normal.x * radii.x;
    const y: number = normal.y * radii.y;
    const reach: number = Math.sqrt(x * x + y * y);
    return {
      reach,
      x: x / reach,
      y: y / reach,
      middle: normal.x * center.x + normal.y * center.y,
    };
  };
  return {
    span: (normal) => {
      const { middle, reach } = read(normal);
      return [middle - reach, middle + reach];
    },
    cut: (normal, at) => {
      const { x, y, middle, reach } = read(normal);
      const near: number = (at - middle) / reach;
      if (!(Math.abs(near) < 1)) return [];
      const half: number = Math.sqrt((1 - near) * (1 + near));
      return [-half, half].map(
        (along): IAutoMovieVector2 => ({
          x: center.x + radii.x * (x * near - y * along),
          y: center.y + radii.y * (y * near + x * along),
        }),
      );
    },
  };
}

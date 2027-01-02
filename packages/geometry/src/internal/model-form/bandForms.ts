import type {
  IAutoMovieModelShapePath,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";

/** The flat bars from each point to the next, each a convex cell with its corners shared at the turns. */
export function bandForms(
  points: readonly IAutoMovieVector3[],
  { width, thickness, across }: IAutoMovieModelShapePath.ISection,
  closed: boolean,
  moments: boolean = true,
): IModelForm[] {
  if (width <= 0 || thickness <= 0)
    throw new RangeError("A flat path needs a positive width and thickness");
  const count: number = closed ? points.length : points.length - 1;
  const bars: readonly IBar[] = Array.from({ length: count }, (_, i): IBar => {
    const from: IAutoMovieVector3 = points[i]!;
    const to: IAutoMovieVector3 = points[(i + 1) % points.length]!;
    const run: IAutoMovieVector3 = subtract(to, from);
    const way: IAutoMovieVector3 = normalize(run);
    if (length(way) <= 0)
      throw new RangeError("A bar needs distinct endpoints");
    const out: IAutoMovieVector3 = normalize(cross(way, across));
    if (length(out) <= 0)
      throw new RangeError("The width of a flat path cannot run along one of its bars");
    const wide: IAutoMovieVector3 = cross(out, way);
    const corners: readonly IAutoMovieVector3[] = CORNERS.map((
      [s, t],
    ): IAutoMovieVector3 =>
      add(scale(wide, s * width), scale(out, t * thickness)));
    return { from, to, way, wide, corners, half: length(run) / 2 };
  });
  const starts: (readonly IAutoMovieVector3[])[] = bars.map(
    ({ from, corners }) =>
      corners.map((corner): IAutoMovieVector3 => add(from, corner)),
  );
  const ends: (readonly IAutoMovieVector3[])[] = bars.map(({ to, corners }) =>
    corners.map((corner): IAutoMovieVector3 => add(to, corner)),
  );
  for (let i: number = closed ? 0 : 1; i < count; ++i) {
    const last: number = (i + count - 1) % count;
    const shared: readonly IAutoMovieVector3[] | null = mitre(
      bars[last]!,
      bars[i]!,
    );
    if (!shared) continue;
    starts[i] = shared;
    ends[last] = shared;
  }
  return bars.map((_, i): IModelForm =>
    convexForm([...starts[i]!, ...ends[i]!], moments),
  );
}

/** One bar of the band. */
interface IBar {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;

  /** Unit direction it runs in. */
  readonly way: IAutoMovieVector3;

  /** Unit direction of its width. */
  readonly wide: IAutoMovieVector3;

  /** Its four corners about its centreline. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Half its length. */
  readonly half: number;
}

/** The corners of a rectangle as shares of its sides. */
const CORNERS: readonly (readonly [number, number])[] = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
];

/**
 * The corners that two bars share in the plane that halves their turn, or `null` where one
 * would have to run on, or end short, by more than half its length.
 *
 * Bars that also twist against each other share the middle between their corners.
 */
function mitre(before: IBar, after: IBar): readonly IAutoMovieVector3[] | null {
  const normal: IAutoMovieVector3 = normalize(add(before.way, after.way));
  const lean: number = dot(before.way, normal);
  if (lean <= 0 || dot(before.wide, after.wide) <= 0) return null;
  const shared: IAutoMovieVector3[] = [];
  for (const [k, corner] of before.corners.entries()) {
    const other: IAutoMovieVector3 = after.corners[k]!;
    const ahead: number = -dot(corner, normal) / lean;
    const back: number = -dot(other, normal) / lean;
    if (Math.abs(ahead) > before.half || Math.abs(back) > after.half)
      return null;
    shared.push(
      add(
        after.from,
        scale(
          add(
            add(corner, scale(before.way, ahead)),
            add(other, scale(after.way, back)),
          ),
          0.5,
        ),
      ),
    );
  }
  return shared;
}

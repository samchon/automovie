import type {
  IAutoMovieConstructionLoft,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;
type Corners<D extends string> = readonly Bound<IAutoMovieVector3, D>[];

/** The sines of 30 and 60 degrees: how far a quarter round has come along its two radii. */
const ROUND = [0.5, Math.sqrt(0.75)] as const;

/**
 * A hull's wall that runs smoothly from section to section through the declared corners. The
 * sides and the bottom are flat, and a quarter round joins them between the chine and the flat
 * of the bottom, so the hull keeps the beam and the draft that its corners state.
 *
 * @param outer Sections of the outer face at increasing Z.
 * @param inner The same corners on the inner face.
 * @param flat The corner from which the flat of the bottom runs to the next one.
 */
export function smoothHull<D extends string>(
  outer: readonly Corners<D>[],
  inner: readonly Corners<D>[],
  flat: number,
): Bound<IAutoMovieConstructionLoft, D> {
  const between = (
    axis: "x" | "y",
    from: Corners<D>[number],
    to: Corners<D>[number],
    share: number,
  ) =>
    sum<D>(scaled<D>(1 - share, from[axis]), scaled<D>(share, to[axis]));
  const face = (side: "outer" | "inner", corners: Corners<D>) => corners.flatMap((
    corner,
    order,
  ) => {
    const next = corners[order + 1];
    // A side leaves the chine upright, and the bottom leaves its flat level.
    const down: boolean = order === flat - 1;
    const round = next && (down || order === flat + 1)
      ? ROUND.map((first, step) => {
          const second = 1 - ROUND[1 - step]!;
          return { point: [
            between("y", corner, next, down ? first : second),
            between("x", corner, next, down ? second : first),
          ] as const };
        })
      : [];
    return [{ point: [corner.y, corner.x] as const, mark: `${side}${order}`, corner: true }, ...round];
  });
  return Sketch.loft<D>(
    outer.map((points, station) =>
      Sketch.section<D>(points[0]!.z, [
        ...face("outer", points),
        ...face("inner", inner[station]!).reverse(),
      ]),
    ),
    {
      type: "straight",
      origin: { x: 0, y: 0, z: 0 },
      u: { x: 0, y: 1, z: 0 },
      v: { x: 1, y: 0, z: 0 },
    },
  );
}

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;
type Corners<D extends string> = readonly Bound<IAutoMovieVector3, D>[];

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
): Bound<IAutoMovieModelDrawing.ILoft, D> {
  const face = (side: "outer" | "inner", corners: Corners<D>) => {
    const outline: AutoMovieArchetypeSketch.ISection<D>["outline"][number][] = [];
    const mark = (index: number) => ({ mark: `${side}${index}`, corner: true });
    const inward = side === "inner";
    for (let i = 0; i < corners.length; ++i) {
      const a = corners[i]!;
      const b = corners[i + 1];
      const down = i === flat - 1;
      if (!b || (!down && i !== flat + 1)) {
        outline.push({ point: [a.y, a.x], ...mark(i) });
        continue;
      }
      // Section u points up and v to port. The inner skin runs in reverse.
      const chine = down ? a : b;
      const bottom = down ? b : a;
      const from = down ? -90 : 180;
      const to = down ? -180 : 90;
      outline.push({
        center: { x: chine.y, y: bottom.x },
        radii: { x: difference<D>(chine.y, bottom.y), y: difference<D>(b.x, a.x) },
        from: inward ? to : from,
        to: inward ? from : to,
        start: mark(inward ? i + 1 : i),
        end: mark(inward ? i : i + 1),
      });
      ++i;
    }
    return inward ? outline.reverse() : outline;
  };
  return AutoMovieArchetypeSketch.loft<D>(
    outer.map((points, station) =>
      AutoMovieArchetypeSketch.section<D>(points[0]!.z, [
        ...face("outer", points),
        ...face("inner", inner[station]!),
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

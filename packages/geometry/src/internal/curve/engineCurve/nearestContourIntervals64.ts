import type {
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieNearestContourIntervals64,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinAlgebra64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinAlgebra64";
import { AutoMovieGeometryContourSlit64 } from "../../../geometry/surface/AutoMovieGeometryContourSlit64";

/**
 * Join each loop to its nearest unused loop of the same winding on the next
 * section, closest pair first. A loop left alone is an unsupported group.
 */
export function nearestContourIntervals64(
  input: IAutoMovieNearestContourIntervals64,
): IAutoMovieContourLoft64.IInterval[] {
  const { sections, events, samples }: IAutoMovieNearestContourIntervals64 = input;
  const points: AutoMovieVector3Tuple[][][] = sections.map(
    ({ loops }: IAutoMovieContourLoft64.ISection): AutoMovieVector3Tuple[][] =>
      loops.map(
        (
          { curve }: IAutoMovieContourLoft64.ISectionLoop,
        ): AutoMovieVector3Tuple[] =>
          curve.spans.flatMap((span): AutoMovieVector3Tuple[] => {
            const controls: AutoMovieVector3Tuple[] = span.map(
              ([x, y, z]): AutoMovieVector3Tuple => [x, y, z],
            );
            return Array.from(
              { length: samples },
              (_: unknown, i: number): AutoMovieVector3Tuple =>
                AutoMovieGeometryBernsteinAlgebra64.value(controls, i / samples),
            );
          }),
      ),
  );
  return sections.slice(1).map((
    above: IAutoMovieContourLoft64.ISection,
    k: number,
  ): IAutoMovieContourLoft64.IInterval => {
    const below: IAutoMovieContourLoft64.ISection = sections[k]!;
    const groups: IAutoMovieContourLoft64.IIncidenceGroup[] = events
      .filter((event: IAutoMovieContourLoft64.IEvent): boolean =>
        event.beforeMm === below.coordinateMm && event.afterMm === above.coordinateMm)
      .map((
        { before, after }: IAutoMovieContourLoft64.IEvent,
      ): IAutoMovieContourLoft64.IIncidenceGroup =>
        ({ before, after, supported: true, reason: null }));
    const usedBelow: Set<number> = new Set(groups.flatMap((
      group,
    ): readonly number[] => group.before));
    const usedAbove: Set<number> = new Set(groups.flatMap((
      group,
    ): readonly number[] => group.after));
    const pairs = below.loops
      .flatMap((a, i: number): { i: number; j: number; distance: number }[] =>
        usedBelow.has(i)
          ? []
          : above.loops.flatMap((
            b,
            j: number,
          ): { i: number; j: number; distance: number }[] =>
              usedAbove.has(j) || a.winding !== b.winding
                ? []
                : [{ i, j, distance: separation(points[k]![i]!, points[k + 1]![j]!) }]))
      .sort((a, b): number => a.distance - b.distance);
    for (const { i, j } of pairs) {
      if (usedBelow.has(i) || usedAbove.has(j)) continue;
      usedBelow.add(i);
      usedAbove.add(j);
      groups.push({ before: [i], after: [j], supported: true, reason: null });
    }
    const reason: string = "No loop of the same winding is left on the other section";
    for (let i: number = 0; i < below.loops.length; ++i)
      if (!usedBelow.has(i))
        groups.push({ before: [i], after: [], supported: false, reason });
    for (let j: number = 0; j < above.loops.length; ++j)
      if (!usedAbove.has(j))
        groups.push({ before: [], after: [j], supported: false, reason });
    return { beforeMm: below.coordinateMm, afterMm: above.coordinateMm, groups };
  });
}

/** Mean distance of either loop's points from the other's closed polyline. */
function separation(
  a: AutoMovieVector3Tuple[],
  b: AutoMovieVector3Tuple[],
): number {
  return (directed(a, b) + directed(b, a)) / 2;
}

function directed(
  from: AutoMovieVector3Tuple[],
  to: AutoMovieVector3Tuple[],
): number {
  let sum: number = 0;
  for (const point of from) {
    let nearest: number = Infinity;
    for (let i: number = 0; i < to.length; ++i)
      nearest = Math.min(
        nearest,
        AutoMovieGeometryContourSlit64.closest(point, to[i]!, to[(i + 1) % to.length]!).distance,
      );
    sum += nearest;
  }
  return sum / from.length;
}

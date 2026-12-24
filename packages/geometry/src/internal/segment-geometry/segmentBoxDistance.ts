import type {
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Distance in metres from a segment to an axis-aligned box, zero where they
 * meet.
 *
 * Between the places where the segment passes a plane of the box's faces, the
 * squared distance is one parabola of the place, so its least value stands at
 * the parabola's vertex or at an end of that interval.
 */
export function segmentBoxDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  box: IAutoMoviePropBox,
): number {
  const axes = ["x", "y", "z"] as const;
  const cuts: number[] = [0, 1];
  for (const axis of axes)
    for (const face of [box.min[axis], box.max[axis]]) {
      const at: number = (face - a[axis]) / (b[axis] - a[axis]);
      if (at > 0 && at < 1) cuts.push(at);
    }
  cuts.sort((one: number, other: number): number => one - other);

  /** Distance from the segment's point at `share` to the box. */
  function distanceAt(share: number): number {
    const [x, y, z] = axes.map((axis): number => {
      const place: number = a[axis] + (b[axis] - a[axis]) * share;
      return Math.max(box.min[axis] - place, place - box.max[axis], 0);
    });
    return Math.hypot(x!, y!, z!);
  }

  let least: number = distanceAt(0);
  for (let i: number = 1; i < cuts.length && least > 0; ++i) {
    const low: number = cuts[i - 1]!;
    const high: number = cuts[i]!;
    let slope: number = 0;
    let curve: number = 0;
    for (const axis of axes) {
      const span: number = b[axis] - a[axis];
      const middle: number = a[axis] + span * ((low + high) / 2);
      if (middle >= box.min[axis] && middle <= box.max[axis]) continue;
      const face: number = middle < box.min[axis]
        ? box.min[axis]
        : box.max[axis];
      slope += span * (a[axis] - face);
      curve += span * span;
    }
    const vertex: number = curve === 0
      ? low
      : Math.min(high, Math.max(low, -slope / curve));
    least = Math.min(least, distanceAt(vertex), distanceAt(high));
  }
  return least;
}

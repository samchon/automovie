import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { boundCoveredRegions } from "../planar-region/boundCoveredRegions";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { cutGaps } from "./cutGaps";
import { cutHoles } from "./cutHoles";
import { cutMeet } from "./cutMeet";

/**
 * The line a panel is cut along: each edge offset to its right by its allowance, and two
 * neighbours met. Edges in one line with unequal allowances keep the step between them.
 *
 * When a concave corner or tight concave curve would fold the mitered offset into a
 * self-crossing swallowtail, the outer boundary of the positive-winding offset union is
 * extracted with exact planar arithmetic so the cut outline stays simple.
 *
 * Two allowances that overlap can close a place between them that neither covers, such as the
 * inside of a slot that narrows at its mouth. It gets a cut line of its own, and `cutArea`
 * leaves it out.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): an offset by segments
 * @throws RangeError when the piece has no simple counterclockwise outline.
 */
export function cutOutline(
  panel: IAutoMovieGarmentPanel,
): IAutoMovieGarmentCut.IOutline {
  const ring: IAutoMovieVector2[] = [];
  const allowances: number[] = [];
  const offsets: [IAutoMovieVector2, IAutoMovieVector2][] = [];
  for (const edge of panel.edges)
    for (let i: number = 1; i < edge.points.length; ++i) {
      const p: IAutoMovieVector2 = edge.points[i - 1]!;
      const q: IAutoMovieVector2 = edge.points[i]!;
      ring.push(p);
      allowances.push(edge.allowance);
      const scale: number = edge.allowance /
        hypotBinary64(q.x - p.x, q.y - p.y);
      const x: number = scale * (q.y - p.y);
      const y: number = scale * (p.x - q.x);
      offsets.push([
        { x: p.x + x, y: p.y + y },
        { x: q.x + x, y: q.y + y },
      ]);
    }
  const grossArea: number = area(ring);
  const rawPoints: IAutoMovieVector2[] = [];
  for (const [i, [c, d]] of offsets.entries()) {
    const previous: number = (i + offsets.length - 1) % offsets.length;
    const [a, b] = offsets[previous]!;
    const p = ring[previous]!, q = ring[i]!, r = ring[(i + 1) % ring.length]!;
    // Collinear stations on one run can have different segment lengths.
    // Their unit normals can differ by a rounding bit after scaling.
    if ((b.x === c.x &&
      b.y === c.y) || (allowances[i] === allowances[previous] &&
      (q.x -
        p.x) * (r.y -
        q.y) === (q.y -
        p.y) * (r.x -
        q.x))) rawPoints.push(b);
    else if (allowances[i] === allowances[previous] &&
      (q.x - p.x) * (r.x - q.x) + (q.y - p.y) * (r.y - q.y) >= 0) {
      // The miter displacement has projection h on both outward unit
      // normals. Use h(u + v)/(1 + u·v) for forward turns, where the
      // denominator is at least one even on a subdivided straight hem.
      const x = q.x - p.x, y = q.y - p.y;
      const s = r.x - q.x, t = r.y - q.y;
      const first = hypotBinary64(x, y), second = hypotBinary64(s, t);
      const factor = allowances[i]! / (1 + (x * s + y * t) / (first * second));
      rawPoints.push({
        x: q.x + factor * (y / first + t / second),
        y: q.y - factor * (x / first + s / second),
      });
    } else {
      const m: IAutoMovieVector2 | undefined = cutMeet(a, b, c, d);
      if (m) rawPoints.push(m);
      else rawPoints.push(b, c);
    }
  }
  const { outer: points, holes: pockets = [] }: IAutoMoviePlanarRegion =
    planarRingFailure(rawPoints, panel.id) === null
      ? { outer: rawPoints }
      : resolveConcaveOffset(panel.id, ring, allowances, offsets);
  const holes: IAutoMovieVector2[][] = [
    ...cutGaps(panel),
    ...cutHoles({ ...panel, darts: [] }),
  ];
  return {
    panel: panel.id,
    points,
    ...(pockets.length && { pockets }),
    ...(holes.length && { holes }),
    grossArea,
    // The pockets run clockwise, so their areas are negative.
    cutArea: pockets.reduce(
      (sum: number, loop): number => sum + measurePlanarArea(loop),
      area(points),
    ),
  };

  function area(loop: readonly IAutoMovieVector2[]): number {
    const error: string | null = planarRingFailure(loop, panel.id);
    if (error) throw new RangeError(error);
    const result: number = measurePlanarArea(loop);
    // Own planar area sum can overflow binary64 on extreme loops.
    if (result <= 0 || result === Infinity)
      throw new RangeError(`Piece ${panel.id} needs a representable counterclockwise loop`);
    return result;
  }
}

/**
 * Extract the region that a panel covers with its allowances when concave
 * turns fold adjacent or nearby offset segments across each other.
 *
 * Convex corners retain their forward miter join; concave corners bridge
 * through the original corner vertex (`b -> q -> c`) so no offset segment ever
 * reverses or shoots past its support into the exterior. Exact positive-winding
 * boundary extraction (`w > 0`) then trims every concave swallowtail and overlap.
 *
 * So bridged, the loop is the boundary of the panel, of a strip along each edge
 * and of a wedge at each convex corner, all counterclockwise. Each strip shares its
 * edge with the panel, so together they cover one region, whose holes are the
 * places that allowances close between them.
 */
function resolveConcaveOffset(
  id: string,
  ring: readonly IAutoMovieVector2[],
  allowances: readonly number[],
  offsets: readonly [IAutoMovieVector2, IAutoMovieVector2][],
): IAutoMoviePlanarRegion {
  const bridged: IAutoMovieVector2[] = [];
  for (const [i, [c, d]] of offsets.entries()) {
    const previous: number = (i + offsets.length - 1) % offsets.length;
    const [a, b] = offsets[previous]!;
    const p: IAutoMovieVector2 = ring[previous]!;
    const q: IAutoMovieVector2 = ring[i]!;
    const r: IAutoMovieVector2 = ring[(i + 1) % ring.length]!;
    const dx: number = q.x - p.x;
    const dy: number = q.y - p.y;
    const sx: number = r.x - q.x;
    const sy: number = r.y - q.y;
    const cross: number = dx * sy - dy * sx;
    if (
      (b.x === c.x &&
      b.y === c.y) ||
      (allowances[i] === allowances[previous] &&
      cross === 0)
    ) {
      pushUnique(bridged, b);
    } else if (cross === 0) {
      pushUnique(bridged, b);
      pushUnique(bridged, c);
    } else if (cross > 0) {
      if (allowances[i] === allowances[previous] && dx * sx + dy * sy >= 0) {
        const first: number = hypotBinary64(dx, dy);
        const second: number = hypotBinary64(sx, sy);
        const factor: number =
          allowances[i]! / (1 + (dx * sx + dy * sy) / (first * second));
        pushUnique(bridged, {
          x: q.x + factor * (dy / first + sy / second),
          y: q.y - factor * (dx / first + sx / second),
        });
      } else {
        const m: IAutoMovieVector2 | undefined = cutMeet(a, b, c, d);
        if (
          m !== undefined &&
          (m.x - b.x) * dx + (m.y - b.y) * dy >= 0 &&
          (c.x - m.x) * sx + (c.y - m.y) * sy >= 0
        ) {
          pushUnique(bridged, m);
        } else {
          pushUnique(bridged, b);
          pushUnique(bridged, c);
        }
      }
    } else {
      pushUnique(bridged, b);
      pushUnique(bridged, q);
      pushUnique(bridged, c);
    }
  }
  while (
    bridged.length > 1 &&
    bridged[0]!.x === bridged.at(-1)!.x &&
    bridged[0]!.y === bridged.at(-1)!.y
  )
    bridged.pop();
  const bounded = boundCoveredRegions(
    [bridged],
    [0],
    1,
    (windings: readonly number[]): boolean => windings[0]! > 0,
  );
  if (!bounded.success)
    throw new RangeError(`Piece ${id} has no cut line: ${bounded.errors[0]!.reason}`);
  // Regions come by growing area, and only rounding can part a smaller one from the last.
  const region: IAutoMoviePlanarRegion | undefined = bounded.value.at(-1);
  if (!region) throw new RangeError(`Piece ${id} covers no area with its allowances`);
  return region;
}

function pushUnique(loop: IAutoMovieVector2[], point: IAutoMovieVector2): void {
  const previous: IAutoMovieVector2 | undefined = loop.at(-1);
  if (
    previous === undefined ||
    previous.x !== point.x ||
    previous.y !== point.y
  )
    loop.push(point);
}

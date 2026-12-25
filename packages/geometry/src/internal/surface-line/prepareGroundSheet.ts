import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieEnvironmentPlanPoint,
} from "@automovie/interface";

import type { IGroundRange } from "./IGroundRange";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";
import { prepareGroundRange } from "./prepareGroundRange";

/**
 * Prepare how a ground stands around a line.
 *
 * Along a line the height over the ground falls wherever `g · e_plan − e_up` is above 0 for the climb `g`,
 * and that over the length of `(−g, 1)` is the cosine against the normal. The tube is halved until each
 * part of it lies wholly over the ground, wholly below it, or has only climbs against which it falls and
 * no rim. So the height over the ground changes its sign once at most along each line of the tube.
 */
export function prepareGroundSheet(
  { rule, boundary, holes }: IAutoMovieEnvironmentGroundGeometry,
): NonNullable<ISurfaceLineBody["sheet"]> {
  let read: ReturnType<typeof prepareGroundRange> | null = null;
  const rims: readonly (readonly [IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentPlanPoint])[] =
    [boundary, ...holes].flatMap((ring) =>
      ring.map(
        (corner, index) => [corner, ring[(index + 1) % ring.length]!] as const,
      ),
    );
  return (from, along, radius, near, far) => {
    if (read === null) read = prepareGroundRange(rule);
    const ranges: ReturnType<typeof prepareGroundRange> = read;
    /** How far the round tube reaches from its line along each axis. */
    const wide = (share: number): number => radius *
      Math.sqrt(Math.max(0, 1 - share * share));
    const span = (
      origin: number,
      share: number,
      first: number,
      last: number,
    ): readonly [number, number] => {
      const [one, two]: readonly [number, number] = [
        origin + first * share,
        origin + last * share,
      ];
      return [
        Math.min(one, two) - wide(share),
        Math.max(one, two) + wide(share),
      ];
    };
    const found: IGroundRange[] = [];
    let against: number = 1;
    if (!settle(near, far, 0)) return null;
    const [first]: readonly IGroundRange[] = found;
    if (first === undefined) return null;
    const flat: boolean = found.every(
      ({ x, z }) => [...x, first.x[0]].every((one) => one === x[0]) && [...z, first.z[0]].every((
        one,
      ) => one === z[0]),
    );
    // A border between two parts comes into one of them, which has an edge then.
    return { against, bend: Math.max(...found.map(({ bend }) => bend)), flat };

    function settle(begin: number, end: number, depth: number): boolean {
      const [x, y, z] = [
        span(from.x, along.x, begin, end),
        span(from.y, along.y, begin, end),
        span(from.z, along.z, begin, end),
      ];
      const range: IGroundRange = ranges([x[0], z[0]], [x[1], z[1]]);
      if (y[0] > range.height[1] || y[1] < range.height[0]) return true;
      const falls: number = Math.min(range.x[0] * along.x, range.x[1] * along.x) + Math.min(range.z[0] * along.z, range.z[1] * along.z) -
        along.y;
      if (
        falls > 0 &&
        !rims.some(([start, stop]) => crosses(start, stop, x, z))
      ) {
        const steep = ([least, most]: readonly [number, number]): number => Math.max(
          least * least,
          most * most,
        );
        against =
          Math.min(against, falls / Math.sqrt(1 + steep(range.x) + steep(range.z)));
        found.push(range);
        return true;
      }
      if (depth === HALVINGS || end - begin <= 2 * radius) return false;
      const middle: number = (begin + end) / 2;
      return settle(begin, middle, depth + 1) && settle(middle, end, depth + 1);
    }
  };
}

/** How often a stretch of the tube is halved, so that at most 1024 parts are read. */
const HALVINGS: number = 10;

/** Whether a side of the rim comes into a rectangle of the plan. */
function crosses(
  from: IAutoMovieEnvironmentPlanPoint, to: IAutoMovieEnvironmentPlanPoint, x: readonly [number, number], z: readonly [number, number],
): boolean {
  let [first, last]: [number, number] = [0, 1];
  for (
    const [start, way, [least, most]] of
    [
      [from.x, to.x - from.x, x],
      [from.z, to.z - from.z, z],
    ] as const
  ) {
    if (way === 0) {
      if (start < least || start > most) return false;
      continue;
    }
    const [one, two]: readonly [number, number] = [
      (least - start) / way,
      (most - start) / way,
    ];
    first = Math.max(first, Math.min(one, two));
    last = Math.min(last, Math.max(one, two));
  }
  return first <= last;
}

import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import { HUMAN_LID_OWNERS } from "./HUMAN_LID_OWNERS";
import { HUMAN_LID_RING } from "./HUMAN_LID_RING";
import type { IHumanLidPoint } from "./IHumanLidPoint";

/**
 * What the margins of two lids still lack to meet at the end of a blink.
 *
 * A lid is as thick as its margin is wide. Where only the back edges meet, the
 * margins stay open before them: the front edges run past the back ones at both
 * corners, where the skin next to a fixed corner hardly moves. So every point of
 * a margin meets the point of the other lid that lies at the same share of the
 * lid's length and of the margin's width. Both take the place between them that
 * the upper lid's share of the blink gives, at their mean clearance. The skin
 * before the front edge goes with it less and less, so that the edge stays smooth.
 *
 * The drawn lids are one ring round the opening whose chart tells those shares
 * (`HUMAN_LID_RING`). A point whose partner is cut away by the pocket takes the
 * nearest one that is left.
 *
 * @param mesh Rest skin and material charts.
 * @param triangles Triangles round the eyes, as vertex indices.
 * @param points The skin's samples about this eye by vertex. Others are not paired.
 * @param closed Where the blink brings each sample, in eye-centred head axes, metres.
 * @param radius The globe's radius along a direction from its centre, metres.
 * @param blink Fraction of the opening travelled by the upper lid.
 * @returns Shifts of the closed samples, metres. None without drawn lids.
 */
export function meetHumanLidMargins(
  mesh: Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">,
  triangles: readonly number[],
  points: ReadonlyMap<number, IHumanLidPoint>,
  closed: ReadonlyMap<number, AutoMovieVector3Tuple>,
  radius: (x: number, y: number, z: number) => number,
  blink: number,
): Map<number, AutoMovieVector3Tuple> {
  const { coordinates, owners }: typeof mesh = mesh;
  const front: number = 2 * Math.PI * HUMAN_LID_RING.front;
  const own = (v: number): boolean => points.has(v) &&
    HUMAN_LID_OWNERS.has(owners[coordinates[3 * v]!]!);
  const across = (v: number): number => coordinates[3 * v + 2]! / front;
  const near: IFlat[] = [];
  const moved: Set<number> = new Set();
  for (let t: number = 0; t < triangles.length; t += 3) {
    const three: number[] = [
      triangles[t]!,
      triangles[t + 1]!,
      triangles[t + 2]!,
    ];
    if (!three.every((v: number): boolean => own(v) && coordinates[3 * v + 2]! < Math.PI) ||
        !three.some((v: number): boolean => across(v) < RELEASE)) continue;
    // Where the chart breaks, a triangle can span much of the ring and would be near to all.
    const along: number[] = three.map((v: number): number =>
      share(coordinates[3 * v + 1]!),
    );
    if (Math.max(...along) - Math.min(...along) >= BROKEN) continue;
    // The ring is closed, so the corners count from the first one by the shorter way.
    const first: number = coordinates[3 * three[0]! + 1]!;
    const ways: number[] = three.map((v: number): number =>
      turn(coordinates[3 * v + 1]! - first),
    );
    near.push({
      three,
      first,
      ways,
      heights: three.map((v: number): number => WIDTH * across(v)),
      reach: Math.max(...ways.map(Math.abs)),
    });
    for (const v of three) if (across(v) < RELEASE) moved.add(v);
  }
  const result: Map<number, AutoMovieVector3Tuple> = new Map();
  for (const v of moved) {
    const station: number = coordinates[3 * v + 1]!;
    // Both corners lie halfway between two stations.
    const mirror: number = HUMAN_LID_RING.stations - 1 - station;
    const goal: number = WIDTH * across(v);
    let least: number = Infinity;
    let partner: { three: readonly number[]; shares: readonly [number, number, number] } | undefined;
    for (const { three, first, ways, heights, reach } of near) {
      const from: number = turn(first - mirror);
      if (Math.abs(from) - reach >= least) continue;
      const { shares, distance } = closest(
        [0, goal],
        [from, heights[0]!],
        [from + ways[1]!, heights[1]!],
        [from + ways[2]!, heights[2]!],
      );
      if (distance >= least) continue;
      least = distance;
      partner = { three, shares };
    }
    const { three, shares }: NonNullable<typeof partner> = partner!;
    const mix = (read: (point: IHumanLidPoint) => number): number =>
      three.reduce(
        (sum: number, w: number, k: number): number => sum + shares[k]! * read(points.get(w)!),
        0,
      );
    const { rest, gap }: IHumanLidPoint = points.get(v)!;
    const way: number = station > HUMAN_LID_RING.stations / 2 - 0.5 && station < HUMAN_LID_RING.stations - 0.5
      ? blink
      : 1 - blink;
    const met: number[] = rest.map(
      (value: number, k: number): number => value + way * (mix((point) => point.rest[k]!) - value),
    );
    const size: number = Math.hypot(...met);
    const scale: number = (radius(met[0]! / size, met[1]! / size, met[2]! / size) +
      (gap +
      mix((
      point,
    ) => point.gap)) / 2) /
      size;
    const held: number = Math.max(
      0,
      Math.min(1, (RELEASE - across(v)) / (RELEASE - 1)),
    );
    const weight: number = AutoMovieGeometryUnitStepOperations.smoothstep(held);
    result.set(
      v,
      closed.get(v)!.map((value: number, k: number): number => weight * (scale * met[k]! - value)) as AutoMovieVector3Tuple,
    );
  }
  return result;
}

/** A triangle on the lids' chart. */
interface IFlat {
  /** Vertices of the corners. */
  three: readonly number[];

  /** Station of the first corner, and the stations from there to each corner. */
  first: number;
  ways: readonly number[];

  /** Places of the corners across the margin, in stations. */
  heights: readonly number[];

  /** Farthest way from the first corner. */
  reach: number;
}

/** Width of a margin on the chart, in stations of the ring: a lid is some twenty stations long and ten times as long as its margin is wide. */
const WIDTH: number = 2;

/** From here on, in widths of the margin from the back edge, the skin is free of the margin. ESTIMATE: below the fold of the upper lid. */
const RELEASE: number = 2.5;

/** Share of the lid's length that no triangle spans. */
const BROKEN: number = 0.1;

/** Share of the lid's length at a station, from the inner corner. */
function share(station: number): number {
  return (1 +
    Math.cos(2 * Math.PI * (station + 0.5) / HUMAN_LID_RING.stations)) /
    2;
}

/** The shorter way round the ring, in stations. */
function turn(way: number): number {
  return way -
    HUMAN_LID_RING.stations * Math.round(way / HUMAN_LID_RING.stations);
}

/** The nearest point of a flat triangle by its corners' shares. */
function closest(
  point: readonly [number, number], a: readonly [number, number], b: readonly [number, number], c: readonly [number, number],
): { shares: [number, number, number]; distance: number } {
  const area: number = (b[0] -
    a[0]) * (c[1] -
    a[1]) -
    (b[1] -
    a[1]) * (c[0] -
    a[0]);
  if (area !== 0) {
    const u: number = ((b[0] -
      point[0]) * (c[1] -
      point[1]) -
      (b[1] -
      point[1]) * (c[0] -
      point[0])) /
      area;
    const v: number = ((c[0] -
      point[0]) * (a[1] -
      point[1]) -
      (c[1] -
      point[1]) * (a[0] -
      point[0])) /
      area;
    if (u >= 0 && v >= 0 && u + v <= 1)
      return { shares: [u, v, 1 - u - v], distance: 0 };
  }
  let best: { shares: [number, number, number]; distance: number } = {
    shares: [1, 0, 0],
    distance: Infinity,
  };
  [a, b, c].forEach((from, k): void => {
    const to: readonly [number, number] = [b, c, a][k]!;
    const [x, y]: [number, number] = [to[0] - from[0], to[1] - from[1]];
    const size: number = x * x + y * y;
    const along: number = size === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((point[0] - from[0]) * x + (point[1] - from[1]) * y) / size,
          ),
        );
    const distance: number = Math.hypot(
      from[0] + along * x - point[0],
      from[1] + along * y - point[1],
    );
    if (distance >= best.distance) return;
    const shares: [number, number, number] = [0, 0, 0];
    shares[k] = 1 - along;
    shares[(k + 1) % 3] = along;
    best = { shares, distance };
  });
  return best;
}

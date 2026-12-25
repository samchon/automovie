import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IPairTable } from "./IPairTable";
import { pairLinks } from "./pairLinks";

/**
 * Take the pairs that count at a second: the named ones, and all whose links are near.
 *
 * Two links are near while the room between their balls is no wider than both balls. A ground has
 * no ball that ends, so it is near everything.
 */
export function pairsNear(
  { pieces, prepared, staging }: AutoMovieKinematicsClearanceMeasuring.IMovement,
  { during, moves, times }: IPairTable,
  { named, second, side }: AutoMovieKinematicsClearanceMeasuring.IAt,
  travelCache?: Map<
    IAutoMovieMotionInterval,
    {
      readonly travel: AutoMovieKinematicsLinkTravel.ITravel;
      readonly places: Float64Array;
      readonly secondBuf: Float64Array;
    }
  >,
): AutoMovieKinematicsStatementMeasuring.ISolids {
  const { bodies, first } = prepared;
  const { clearance, tolerance } = staging.staging;
  const slack: number = (clearance?.tolerance ?? tolerance.distance) / 2;
  // Binary search `times` (sorted, non-overlapping intervals) for the interval holding `(second, side)`.
  let time: IAutoMovieMotionInterval | undefined;
  if (times.length > 0) {
    let low: number = 0;
    let high: number = times.length - 1;
    while (low <= high) {
      const mid: number = (low + high) >> 1;
      const cur: IAutoMovieMotionInterval = times[mid]!;
      if (second < cur.start) high = mid - 1;
      else if (second > cur.end) low = mid + 1;
      else {
        // Check if adjacent interval shares boundary `second` and matches `side`.
        time = cur;
        if (side === "left" && second === cur.start && mid > 0 && times[mid - 1]!.end === second)
          time = times[mid - 1]!;
        else if (side === "right" && second === cur.end && mid + 1 < times.length && times[mid + 1]!.start === second)
          time = times[mid + 1]!;
        break;
      }
    }
  }
  if (time === undefined)
    return { bodies, first: first.map(() => -1), pairs: [], slack };

  const table: IPairTable.IDuring = during(time);
  let cached = travelCache?.get(time);
  if (cached === undefined) {
    const travel = AutoMovieKinematicsLinkTravel.prepare({
      movement: {
        type: "pieces",
        staging,
        pieces: pieces.filter(
          ({ interval: { start, end } }) =>
            start <= time.start && time.end <= end,
        ),
      },
      bodies: Int32Array.from(new Set(table.units.map(({ body }) => body))),
      interval: time,
    }).value;
    cached = {
      travel,
      places: new Float64Array(7 * travel.links.length),
      secondBuf: new Float64Array(1),
    };
    travelCache?.set(time, cached);
  }
  const { travel, places, secondBuf } = cached;
  secondBuf[0] = second;
  travel.place(secondBuf, places);
  /** Centre and radius of the ball of each link in the world, or `null` where its body has no place. */
  const balls: readonly (readonly [x: number, y: number, z: number, radius: number] | null)[] = staging.bodies.flatMap(
    ({ rig }, body) =>
      rig.links.map((_, link) => (travel.first[body]! < 0
        ? null
        : ballOf(first[body]! + link, travel.first[body]! + link))),
  );

  // Index `named` pairs by canonical link-pair key for O(1) lookup.
  const namedMap: Map<string, number> = new Map();
  for (const { a, b, gap } of named) {
    const from: number = first[a.body]! + a.link;
    const to: number = first[b.body]! + b.link;
    const key: string = from <= to ? `${from}:${to}` : `${to}:${from}`;
    const prev: number | undefined = namedMap.get(key);
    if (prev === undefined || gap > prev) namedMap.set(key, gap);
  }

  const pairs = pairLinks(table, moves, first).flatMap(
    (
      { pair, statement },
    ): readonly AutoMovieKinematicsStatementMeasuring.ISolidPair[] => {
      const [one, other] = [balls[pair.a]!, balls[pair.b]!];
      if (one === null || other === null) return [];
      const key: string = pair.a <= pair.b ? `${pair.a}:${pair.b}` : `${pair.b}:${pair.a}`;
      const ownGap: number | undefined = namedMap.get(key);
      const apart: number = Math.sqrt(
        (one[0] - other[0]) ** 2 + (one[1] - other[1]) ** 2 + (one[2] - other[2]) ** 2,
      );
      if (ownGap === undefined && apart - pair.gap > 2 * (one[3] + other[3]))
        return [];
      return [
        {
          pair: { ...pair, gap: Math.max(pair.gap, ownGap ?? pair.gap) },
          statement: statement < 0 ? null : statement,
          rank: staging.statements[statement]?.rank ??
            AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" }),
        },
      ];
    },
  );
  const read: ReadonlySet<number> = new Set(
    pairs.flatMap(({ pair }) => [pair.a, pair.b]),
  );
  return {
    bodies,
    pairs,
    slack,
    first: first.map(
      (begin, body) => (staging.bodies[body]!.rig.links.some((_, link) =>
        read.has(begin + link),
      )
        ? begin
        : -1),
    ),
  };

  function ballOf(
    link: number,
    placed: number,
  ): readonly [number, number, number, number] {
    const [x, y, z, radius] = bodies.balls.subarray(
      4 * link,
      4 * link + 4,
    ) as unknown as readonly [number, number, number, number];
    const [px, py, pz, qx, qy, qz, qw] = places.subarray(
      7 * placed,
      7 * placed + 7,
    ) as unknown as readonly [number, number, number, number, number, number, number];
    const [tx, ty, tz] = [
      2 * (qy * z - qz * y),
      2 * (qz * x - qx * z),
      2 * (qx * y - qy * x),
    ];
    return [
      px + x + qw * tx + qy * tz - qz * ty,
      py + y + qw * ty + qz * tx - qx * tz,
      pz + z + qw * tz + qx * ty - qy * tx,
      radius,
    ];
  }
}

import { AutoMovieGeometryRandom } from "@automovie/geometry";
import { sameReading } from "./sameReading";

/**
 * Read live channels forward, backward and in a fixed shuffled order, and
 * report every channel whose reading depends on what was read before it.
 *
 * After animaJS (MIT), commit `9b77a0d`: `test/animals.test.mjs:175-207` and
 * `test/gamebirds.test.mjs:194-212` sample each catalogued motion in order,
 * sample it again in another order and compare every joint. Here the second
 * orders also cross the seconds on both sides of each channel's own edges,
 * where a reader changes the segment it has cached.
 *
 * A reader may reuse the storage it returns, so the forward reading is copied
 * before the next read and the other readings are compared before it.
 *
 * @param channels The live channels by name.
 * @param clock The film seconds at which every channel is read.
 * @param end The film's last second, which no edge reading passes.
 * @param seed The text that fixes the shuffled order.
 * @returns The first differing reading of each channel that differs.
 */
export function compareReadOrders(
  channels: ReadonlyMap<string, compareReadOrders.IChannel>,
  clock: readonly number[],
  end: number,
  seed: string,
): Map<string, compareReadOrders.IMismatch> {
  const names: string[] = [...channels.keys()];
  const visits: Map<number, Set<string>> = new Map();
  for (const seconds of clock) visits.set(seconds, new Set(names));
  for (const [name, { edges = [] }] of channels)
    for (const edge of edges)
      for (const seconds of [edge - SIDE, edge, edge + SIDE]) {
        if (seconds < 0 || seconds > end) continue;
        const visited: Set<string> | undefined = visits.get(seconds);
        if (visited === undefined) visits.set(seconds, new Set([name]));
        else visited.add(name);
      }
  const forward: number[] = [...visits.keys()].sort((a, b) => a - b);

  const previous: Map<string, number> = new Map();
  const expected: Map<number, Map<string, unknown>> = new Map();
  for (const seconds of forward) {
    const row: Map<string, unknown> = new Map();
    for (const name of visits.get(seconds)!) {
      row.set(name, structuredClone(channels.get(name)!.read(seconds)));
      previous.set(name, seconds);
    }
    expected.set(seconds, row);
  }

  const mismatches: Map<string, compareReadOrders.IMismatch> = new Map();
  for (const [order, times] of [
    ["backward", [...forward].reverse()],
    ["shuffled", shuffled(forward, seed)],
  ] as const)
    for (const seconds of times)
      for (const name of visits.get(seconds)!) {
        if (mismatches.has(name)) continue;
        if (!sameReading(expected.get(seconds)!.get(name), channels.get(name)!.read(seconds)))
          mismatches.set(name, { order, seconds, previous: previous.get(name)! });
        previous.set(name, seconds);
      }
  return mismatches;
}

export namespace compareReadOrders {
  /** One live value read at any film second. */
  export interface IChannel {
    /** Read the value. The result may share storage with the next read. */
    read: (seconds: number) => unknown;

    /** Film seconds at which this channel changes the source it reads. */
    edges?: readonly number[];
  }

  /** The first reading of a channel that differs from the forward one. */
  export interface IMismatch {
    /** The order that gave the differing reading. */
    order: "backward" | "shuffled";

    /** The film second read. */
    seconds: number;

    /** The film second this channel was read at just before. */
    previous: number;
  }
}

/** How far either side of an edge is read, seconds. */
const SIDE: number = 1e-6;

/** Every this many shuffled seconds, one is read twice in a row. */
const REPEAT: number = 8;

/**
 * Jump between the first and the last second and back, then read every second
 * once in a seeded Fisher-Yates order, with some read twice in a row.
 */
function shuffled(forward: readonly number[], seed: string): number[] {
  const first: number | undefined = forward[0];
  const last: number | undefined = forward.at(-1);
  if (first === undefined || last === undefined) return [];
  const random = AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed(seed, "read-order"));
  const order: number[] = [...forward];
  for (let i: number = order.length - 1; i > 0; --i) {
    const j: number = Math.floor(random.float(i) * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return [
    first, last, first, last,
    ...order.flatMap((seconds, index) => index % REPEAT === 0 ? [seconds, seconds] : [seconds]),
  ];
}

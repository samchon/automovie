import type { IAutoMovieMotionInterval, IAutoMovieStagedBody, IAutoMovieStagedOrder } from "@automovie/interface";

import type { ReportFinding } from "./ReportFinding";
import { overlaps } from "./overlaps";

/**
 * Order the bodies in every part of the time so that each stands behind what holds it.
 *
 * The bodies are visited by their number, and each lets its holder go first. A body has
 * one holder at a time, so one visit of each is enough. Bodies that hold each other in a
 * ring have no order and are refused together.
 */
export function writeOrders(
  interval: IAutoMovieMotionInterval,
  bodies: readonly Pick<IAutoMovieStagedBody, "id" | "exists" | "placements">[],
  report: ReportFinding,
): readonly IAutoMovieStagedOrder[] {
  const cuts: Float64Array = Float64Array.from(new Set([
    interval.start, interval.end,
    ...bodies.flatMap((body) => [...body.exists, ...body.placements.map((one) => one.interval)].flatMap((one) => [one.start, one.end])),
  ])).sort((a, b) => a - b);
  const orders: IAutoMovieStagedOrder[] = [];
  for (let index: number = 0; index < Math.max(1, cuts.length - 1); ++index) {
    const part: IAutoMovieMotionInterval = { start: cuts[index]!, end: cuts[Math.min(index + 1, cuts.length - 1)]! };
    const holders: readonly number[] = bodies.map(({ exists, placements }) => {
      if (!exists.some((one) => overlaps(one, part))) return ABSENT;
      const placement = placements.find((one) => overlaps(one.interval, part));
      return placement?.type === "held" ? placement.body : -1;
    });
    const order: Int32Array = orderHolders(holders, (ring) => {
      const names: string = ring.map((body) => bodies[body]!.id).join(", ");
      report({
        kind: "cycle", segments: ["bodies", ring[0]!], value: ring, expected: "A body of the ring in the frame of the world",
        reason: `From ${part.start} to ${part.end} s each of ${names} is placed by the next one.`,
        fix: "State the root of one of them in the frame of the world there.",
      });
    });
    const before: IAutoMovieStagedOrder | undefined = orders[orders.length - 1];
    if (before && before.bodies.length === order.length && before.bodies.every((body, at) => body === order[at]!))
      orders[orders.length - 1] = { interval: { start: before.interval.start, end: part.end }, bodies: before.bodies };
    else orders.push({ interval: part, bodies: order });
  }
  return orders;
}

/** Stands for the holder of a body that does not exist. */
const ABSENT: number = -2;

function orderHolders(holders: readonly number[], refuse: (ring: readonly number[]) => void): Int32Array {
  const order: number[] = [];
  const visited: Int32Array = new Int32Array(holders.length);
  for (const [number] of holders.entries()) {
    const chain: number[] = [];
    let body: number = number;
    while (body >= 0 && holders[body]! !== ABSENT && visited[body]! === 0) {
      visited[body] = number + 1;
      chain.push(body);
      body = holders[body]!;
    }
    if (chain.includes(body)) refuse(chain.slice(chain.indexOf(body)));
    order.push(...chain.reverse());
  }
  return Int32Array.from(order);
}

import type { IAutoMovieStagedOrder } from "@automovie/interface";

import { ABSENT } from "./ABSENT";
import type { listHolders } from "./listHolders";

/**
 * Order the bodies in every part of the time so that each stands behind what holds it.
 *
 * The bodies are visited by their number, and each lets its holder go first. A body has
 * one holder at a time, so one visit of each is enough.
 *
 * @param holdings Which body holds each one in each part. None holds itself over others.
 */
export function writeOrders(
  holdings: ReturnType<typeof listHolders>,
): readonly IAutoMovieStagedOrder[] {
  const orders: IAutoMovieStagedOrder[] = [];
  for (const { part, holders } of holdings) {
    const order: Int32Array = orderHolders(holders);
    const before: IAutoMovieStagedOrder | undefined = orders[orders.length - 1];
    if (
      before &&
      before.bodies.length === order.length &&
      before.bodies.every((
      body,
      at,
    ) => body === order[at]!)
    )
      orders[orders.length -
        1] =
        { interval: { start: before.interval.start, end: part.end }, bodies: before.bodies };
    else orders.push({ interval: part, bodies: order });
  }
  return orders;
}

function orderHolders(holders: readonly number[]): Int32Array {
  const order: number[] = [];
  const visited: Uint8Array = new Uint8Array(holders.length);
  for (const number of holders.keys()) {
    const chain: number[] = [];
    for (
      let body: number = number;
      body >= 0 && holders[body] !== ABSENT && visited[body] === 0;
      body = holders[body]!
    ) {
      visited[body] = 1;
      chain.push(body);
    }
    order.push(...chain.reverse());
  }
  return Int32Array.from(order);
}

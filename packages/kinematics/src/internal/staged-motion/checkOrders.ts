import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedOrder,
} from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { covers } from "./covers";
import { findBreak } from "./findBreak";
import { overlaps } from "./overlaps";
import { pointsAt } from "./pointsAt";

/** Test that the orders cover the motion and name each body once, behind what holds it. */
export function checkOrders(
  motion: IAutoMovieStagedMotion,
  report: ReportDamage,
): void {
  const gap: number = findBreak(
    motion.orders.map((one) => one.interval),
    [motion.interval],
  );
  if (gap >= 0)
    return report(["orders", gap], motion.orders[gap]?.interval.start ?? null, `Orders that follow each other from ${motion.interval.start} to ${motion.interval.end} s`);
  motion.orders.forEach((order, number) =>
    checkOrder(motion, order, number, report),
  );
}

function checkOrder(
  motion: IAutoMovieStagedMotion,
  order: IAutoMovieStagedOrder,
  number: number,
  report: ReportDamage,
): void {
  const place: Int32Array = new Int32Array(motion.bodies.length).fill(-1);
  for (const [index, body] of order.bodies.entries()) {
    if (!pointsAt(body, motion.bodies.length))
      return report(["orders", number, "bodies", index], body, `The number of one of ${motion.bodies.length} bodies`);
    if (place[body]! >= 0)
      return report(["orders", number, "bodies", index], body, "Each body once");
    place[body] = index;
  }
  for (const [index, body] of motion.bodies.entries()) {
    const there: boolean = body.exists.some((one) =>
      overlaps(one, order.interval),
    );
    if (there !== place[index]! >= 0)
      return report(["orders", number, "bodies"], index, there ? `Body ${index}, which exists in this time` : `No body ${index}, which does not exist in this time`);
    if (there && !covers(body.exists, order.interval))
      return report(["orders", number, "interval"], index, `An order that begins and ends with body ${index}, which exists for a part of this time only`);
    for (const placement of body.placements)
      if (
        placement.type === "held" &&
        overlaps(placement.interval, order.interval) &&
        place[placement.body]! >= place[index]!
      )
        return report(["orders", number, "bodies", place[index]!], index, `Body ${index} behind body ${placement.body}, which holds it`);
  }
}

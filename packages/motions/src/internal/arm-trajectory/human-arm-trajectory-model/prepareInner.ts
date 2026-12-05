import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";
import type { InnerC } from "./InnerC";

/**
 * Prepare whether a waypoint's coordinates are solved for.
 *
 * Every waypoint is, except the first, where the arm leaves its rest, and the
 * last, where it returns, unless the hold lasts to the end (`IContext.open`).
 *
 * @param c The context.
 * @returns The reader of whether a waypoint is solved for.
 */
export function prepareInner(
  c: Pick<IHumanArmTrajectoryModelContext, InnerC>,
): (k: number) => boolean {
  const last: number = c.open ? c.n - 1 : c.n - 2;
  return (k: number): boolean => k > 0 && k <= last;
}

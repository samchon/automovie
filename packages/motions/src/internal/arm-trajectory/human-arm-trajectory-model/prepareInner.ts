import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";
import type { InnerC } from "./InnerC";

/**
 * Whether a waypoint's coordinates are variables: every waypoint but the
 * first, where the arm leaves its rest, and the last, where it returns,
 * unless the hold lasts to the end (`IContext.open`).
 * Parameter c: The context.
 * Returns: The reader of whether a waypoint is solved for.
 */
export function prepareInner(
  c: Pick<IHumanArmTrajectoryModelContext, InnerC>,
): (k: number) => boolean {
  const last: number = c.open ? c.n - 1 : c.n - 2;
  return (k: number): boolean => k > 0 && k <= last;
}

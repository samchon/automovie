import { STATIC_SUPPORT_HEIGHT_EPSILON } from "../../motion/constants/STATIC_SUPPORT_HEIGHT_EPSILON";
import type { ICheckScopedGaitContactsProps } from "./ICheckScopedGaitContactsProps";

/*
 * Check full-cycle windows for contact or a ground-aligned locomotion path. The
 * rig supplies ankle pivots, so an unpinned ankle alone cannot diagnose an
 * unsupported sole. In the reference gait the root moves the model's ground
 * plane (local Y=0 before articulation) and may bob around that plane.
 */
export function checkScopedGaitContacts(props: ICheckScopedGaitContactsProps): void {
  if (props.period <= 0) return;
  const { indexAt, windowStarts } = props.scope;
  const contacted: Set<number> = new Set();
  for (const plant of props.plants)
    for (
      let window: number = indexAt(plant.start);
      windowStarts[window] !== undefined && windowStarts[window]! <= plant.end;
      ++window
    )
      contacted.add(window);
  for (const [window, { low, high, foot }] of props.groundEvidence) {
    const end: number = Math.min(
      windowStarts[window + 1] ?? props.duration,
      props.duration,
    );
    if (
      end - windowStarts[window]! >= props.period &&
      foot !== undefined &&
      !contacted.has(window) &&
      (low > STATIC_SUPPORT_HEIGHT_EPSILON ||
        high < -STATIC_SUPPORT_HEIGHT_EPSILON)
    )
      props.out.push(
        "range",
        props.path,
        "the authored floor of a full gait cycle must meet its eligible support",
        { ...foot, rootOffset: { low, high } },
      );
  }
}

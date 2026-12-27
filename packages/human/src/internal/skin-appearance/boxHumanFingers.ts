import type { IHumanFingerBox } from "./IHumanFingerBox";
import type { IHumanFingerJoint } from "./IHumanFingerJoint";

/**
 * Box the joints of each hand, so that skin away from both hands asks none of them.
 *
 * @param joints Joints of the fingers of both hands.
 * @param reach How far a joint reaches over the skin around it, millimetres.
 * @returns A box for each hand that has a joint.
 */
export function boxHumanFingers(
  joints: readonly IHumanFingerJoint[],
  reach: number,
): readonly IHumanFingerBox[] {
  return (["left", "right"] as const).flatMap((
    side,
  ): readonly IHumanFingerBox[] => {
    const own: readonly IHumanFingerJoint[] = joints.filter((joint) => joint.side === side);
    if (own.length === 0) return [];
    let left: number = Infinity, right: number = -Infinity;
    let low: number = Infinity, high: number = -Infinity;
    let rear: number = Infinity, front: number = -Infinity;
    for (const { at } of own) {
      left = Math.min(left, at.x);
      right = Math.max(right, at.x);
      low = Math.min(low, at.y);
      high = Math.max(high, at.y);
      rear = Math.min(rear, at.z);
      front = Math.max(front, at.z);
    }
    const pad: number = reach / 1000;
    left -= pad;
    right += pad;
    low -= pad;
    high += pad;
    rear -= pad;
    front += pad;
    return [{
      joints: own,
      holds: (px: number, py: number, pz: number): boolean =>
        px >= left && px <= right && py >= low && py <= high && pz >= rear && pz <= front,
    }];
  });
}

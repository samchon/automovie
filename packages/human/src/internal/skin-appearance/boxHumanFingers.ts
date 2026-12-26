import type { IHumanFingerBox } from "./IHumanFingerBox";
import type { IHumanFingerJoint } from "./IHumanFingerJoint";

/**
 * Box the joints of each hand, so that skin away from both hands asks none of them.
 *
 * @param joints Joints of the fingers of both hands.
 * @param reach How far a joint reaches over the skin around it, millimetres.
 * @returns A box for each hand that has a joint.
 */
export function boxHumanFingers(joints: readonly IHumanFingerJoint[], reach: number): readonly IHumanFingerBox[] {
  return (["left", "right"] as const).flatMap((side): readonly IHumanFingerBox[] => {
    const own: readonly IHumanFingerJoint[] = joints.filter((joint) => joint.side === side);
    if (own.length === 0) return [];
    const [x, y, z]: readonly (readonly [least: number, most: number])[] = (["x", "y", "z"] as const).map((axis) => {
      const places: readonly number[] = own.map(({ at }) => at[axis]);
      return [Math.min(...places) - reach / 1000, Math.max(...places) + reach / 1000];
    });
    return [{
      joints: own,
      holds: (px: number, py: number, pz: number): boolean =>
        px >= x![0] && px <= x![1] && py >= y![0] && py <= y![1] && pz >= z![0] && pz <= z![1],
    }];
  });
}

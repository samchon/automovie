import type { IQuadrupedIncludedAngles } from "./IQuadrupedIncludedAngles";
import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";
import type { QuadrupedJoints } from "./QuadrupedJoints";
import { includedQuadrupedRange } from "./includedQuadrupedRange";

/**
 * Joints whose flexion is that of the measured angles, where there are any. What
 * the angles leave out, and how each joint turns aside, stays that of `joints`.
 *
 * @param joints The joints of the animal that the rest is borrowed from.
 * @param angles The included angles measured on this one.
 */
export function bendQuadrupedJoints(
  joints: QuadrupedJoints,
  angles: Readonly<Partial<IQuadrupedJointAngles>> | undefined,
): QuadrupedJoints {
  return {
    ...joints,
    ...Object.fromEntries(
      (
        Object.entries(angles ?? {}) as [
          keyof IQuadrupedJointAngles,
          IQuadrupedIncludedAngles | undefined,
        ][]
      ).flatMap(([joint, angle]) =>
        angle === undefined
          ? []
          : [[joint, { ...joints[joint], flexion: includedQuadrupedRange(angle) }]],
      ),
    ),
  };
}

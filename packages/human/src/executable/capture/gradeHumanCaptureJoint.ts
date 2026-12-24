import type { ClinicalAxis } from "../../internal/humanoid-rom/ClinicalAxis";
import type { HumanCaptureStance } from "./HumanCaptureStance";

/**
 * One joint turned step by step about one axis, with its other axes at zero.
 *
 * @returns The stances by `<bone>.<axis> <share>`.
 */
export function gradeHumanCaptureJoint(
  bone: string,
  axis: ClinicalAxis,
  shares: readonly number[],
): Record<string, HumanCaptureStance> {
  return Object.fromEntries(shares.map((share: number): [string, HumanCaptureStance] => {
    const turn = (one: ClinicalAxis): number => one === axis ? share : 0;
    return [`${bone}.${axis} ${share}`, {
      [bone]: [turn("flexion"), turn("abduction"), turn("twist")],
    }];
  }));
}

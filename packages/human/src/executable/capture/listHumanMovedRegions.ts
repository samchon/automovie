import { HUMAN_CAPTURE_REGIONS } from "./HUMAN_CAPTURE_REGIONS";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";

/**
 * Show each region in every action that moves one of its bones or joints, and in
 * those that move nothing.
 */
export function listHumanMovedRegions(
  actions: readonly IHumanCaptureAction[],
): IHumanCaptureGroup[] {
  return HUMAN_CAPTURE_REGIONS.map((region): IHumanCaptureGroup => {
    const own: ReadonlySet<string> = new Set([...region.bones ?? [], ...region.joints ?? []]);
    return {
      actions: actions.filter(({ sample: { pose } }) =>
        pose.joints.length === 0 || pose.joints.some(({ bone }) => own.has(bone))),
      of: [region],
    };
  });
}

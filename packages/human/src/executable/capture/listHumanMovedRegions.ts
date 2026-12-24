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
      actions: actions.filter(({ pose: { values } }) => {
        const turned = values.filter(({ coordinate }) => coordinate.axis !== undefined);
        return turned.length === 0 || turned.some(({ coordinate }) => own.has(coordinate.of));
      }),
      of: [region],
    };
  });
}

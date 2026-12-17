import type { IAutoMovieJointPose } from "@automovie/interface";

import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";

/**
 * Select the moving poses by region, preserving the original pose indices.
 * Append neutral and oblique views, then the front and rear axilla
 * diagonals, after the moving sweep so existing seek times remain stable.
 * Reject unknown camera names before returning frames.
 *
 * @param entries Poses in whole-body seek order.
 * @param regions Camera groups and the bones that move each one.
 * @returns Regional views in close-up seek order.
 */
export function listHumanBodyCloseups(
  entries: readonly IHumanCapturePoseEntry[],
  regions: readonly IHumanCaptureBodyRegion[],
): IHumanCaptureBodyFrame[] {
  const neutral: IHumanCaptureBodyFrame[] = [];
  const appended: IHumanCaptureBodyFrame[] = [];
  const oblique: IHumanCaptureBodyFrame[] = [];
  const folds: IHumanCaptureBodyFrame[] = [];
  const frames: IHumanCaptureBodyFrame[] = regions.flatMap((
    region: IHumanCaptureBodyRegion,
  ): IHumanCaptureBodyFrame[] => {
    function resolve(name: string): IHumanCaptureBodyView {
      const view: IHumanCaptureBodyView | undefined =
        HUMAN_CAPTURE_BODY_VIEWS.find(
          (candidate: IHumanCaptureBodyView): boolean => candidate.name === name,
        );
      if (view === undefined)
        throw new Error(`Region ${region.name} names no view "${name}"`);
      return view;
    }
    const views: IHumanCaptureBodyView[] = region.views.map(resolve);
    // The torso hides an elbow across the chest and a knee drawn to it
    // from behind. Vertical views can run down the torso or up the shin.
    const left: boolean = region.centre.startsWith("left");
    const side: string = left ? "left" : "right";
    const name: string = left ? region.name.slice("left-".length) : region.name;
    const extra: IHumanCaptureBodyView | undefined =
      name === "elbow" || name === "knee"
        ? resolve(`back-${side}`)
        : name === "axilla" || name === "foot"
          ? {
              name: `${name === "axilla" ? "below" : "above"}-${side}`,
              direction: [
                left ? Math.SQRT1_2 : -Math.SQRT1_2,
                name === "axilla" ? -Math.SQRT1_2 : Math.SQRT1_2,
                0,
              ],
              up: [0, 1, 0],
            }
          : undefined;
    // Looking up along the arm can hide the armpit behind the elbow.
    // Look past it from both sides of the plane of the raised arm.
    const corners: IHumanCaptureBodyView[] = [];
    if (name === "axilla") {
      const unit: number = 1 / Math.sqrt(3);
      const x: number = left ? unit : -unit;
      corners.push(
        { name: `below-front-${side}`, direction: [x, -unit, unit], up: [0, 1, 0] },
        { name: `below-back-${side}`, direction: [x, -unit, -unit], up: [0, 1, 0] },
      );
    }
    const sweep: IHumanCaptureBodyFrame[] = [];
    for (const [entryIndex, entry] of entries.entries()) {
      const rest: boolean = entry.joints.length === 0;
      if (
        !rest && !entry.joints.some((joint: IAutoMovieJointPose): boolean => region.bones.includes(joint.bone))
      )
        continue;
      const later: boolean = left || entry.supplemental === true;
      const group: IHumanCaptureBodyFrame[] = later ? appended : rest ? neutral : sweep;
      for (const view of views) group.push({ entry, entryIndex, view, region });
      if (extra !== undefined)
        (later ? appended : oblique).push({ entry, entryIndex, view: extra, region });
      for (const view of corners)
        folds.push({ entry, entryIndex, view, region });
    }
    return sweep;
  });
  return [...frames, ...neutral, ...oblique, ...appended, ...folds];
}

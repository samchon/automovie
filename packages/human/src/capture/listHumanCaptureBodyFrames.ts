import type { IAutoMovieSkeleton } from "@automovie/interface";

import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanCaptureBodyEntries } from "./listHumanCaptureBodyEntries";

/**
 * List the frames of the whole-body comparison with MetaHuman (#5118), in
 * seek order, one frame per second of the subject.
 *
 * The poses are `listHumanCaptureBodyEntries`'s. `matrix` draws each
 * pose from all ten `HUMAN_CAPTURE_BODY_VIEWS`, view by view within a pose.
 * `closeups` frames each region of `HUMAN_CAPTURE_BODY_REGIONS`, region by
 * region, in every pose that moves one of its bones, from its views. Neutral
 * and oblique checks follow the original sweep so its seek times stay fixed.
 * Both sides of the comparison read the same list.
 *
 * @param skeleton The prepared skeleton whose ranges bound the sweep.
 * @param kind Which subject's frames to list.
 * @returns The frames in seek order.
 */
export function listHumanCaptureBodyFrames(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
  kind: "matrix" | "closeups",
): IHumanCaptureBodyFrame[] {
  const entries: IHumanCapturePoseEntry[] =
    listHumanCaptureBodyEntries(skeleton);
  if (kind === "matrix")
    return entries.flatMap((entry: IHumanCapturePoseEntry, entryIndex: number) =>
      HUMAN_CAPTURE_BODY_VIEWS.map(
        (view: IHumanCaptureBodyView): IHumanCaptureBodyFrame => ({
          entry,
          entryIndex,
          view,
          region: null,
        }),
      ),
    );
  const neutral: IHumanCaptureBodyFrame[] = [];
  const oblique: IHumanCaptureBodyFrame[] = [];
  const frames: IHumanCaptureBodyFrame[] = HUMAN_CAPTURE_BODY_REGIONS.flatMap((region: IHumanCaptureBodyRegion): IHumanCaptureBodyFrame[] => {
    const views: IHumanCaptureBodyView[] = region.views.map(
      (name: string): IHumanCaptureBodyView => {
        const view: IHumanCaptureBodyView | undefined =
          HUMAN_CAPTURE_BODY_VIEWS.find(
            (candidate: IHumanCaptureBodyView): boolean =>
              candidate.name === name,
          );
        if (view === undefined)
          throw new Error(`Region ${region.name} names no view "${name}"`);
        return view;
      },
    );
    // The torso hides an elbow across the chest and a knee drawn to it
    // from behind. Vertical views can run down the torso or up the shin.
    const extra: IHumanCaptureBodyView | undefined =
      region.name === "elbow" || region.name === "knee"
        ? HUMAN_CAPTURE_BODY_VIEWS.find((view: IHumanCaptureBodyView): boolean => view.name === "back-right")
        : region.name === "axilla" || region.name === "foot"
          ? {
              name: region.name === "axilla" ? "below-right" : "above-right",
              direction: [-Math.SQRT1_2, region.name === "axilla" ? -Math.SQRT1_2 : Math.SQRT1_2, 0],
              up: [0, 1, 0],
            }
          : undefined;
    const sweep: IHumanCaptureBodyFrame[] = [];
    for (const [entryIndex, entry] of entries.entries()) {
      const rest: boolean = entry.joints.length === 0;
      if (!rest && !entry.joints.some((joint): boolean => region.bones.includes(joint.bone))) continue;
      for (const view of views)
        (rest ? neutral : sweep).push({ entry, entryIndex, view, region });
      if (extra !== undefined)
        oblique.push({ entry, entryIndex, view:extra, region });
    }
    return sweep;
  });
  return [...frames,...neutral,...oblique];
}

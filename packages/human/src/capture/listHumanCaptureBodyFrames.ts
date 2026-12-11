import type { IAutoMovieSkeleton } from "@automovie/interface";

import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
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
 * region, in every pose that moves one of its bones, from its views. The
 * MetaHuman side of the comparison reads the same list.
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
  return HUMAN_CAPTURE_BODY_REGIONS.flatMap((region) => {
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
    return entries.flatMap(
      (entry: IHumanCapturePoseEntry, entryIndex: number) =>
        entry.joints.some((joint): boolean => region.bones.includes(joint.bone))
          ? views.map(
              (view: IHumanCaptureBodyView): IHumanCaptureBodyFrame => ({
                entry,
                entryIndex,
                view,
                region,
              }),
            )
          : [],
    );
  });
}

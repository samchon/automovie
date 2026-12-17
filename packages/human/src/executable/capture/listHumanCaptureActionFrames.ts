import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import { HUMAN_CAPTURE_EXPRESSION_VIEWS } from "./HUMAN_CAPTURE_EXPRESSION_VIEWS";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureActionFrame } from "./IHumanCaptureActionFrame";
import type { IHumanCaptureActionPlan } from "./IHumanCaptureActionPlan";
import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanBodyCloseups } from "./listHumanBodyCloseups";

/**
 * Keep the historical face views first. In dialogue, hold each camera for
 * the entire phrase so adjacent frames retain their native time spacing.
 * Each moving region also gets the close-ups of the body survey.
 */
export function listHumanCaptureActionFrames(
  actions: readonly IHumanCaptureAction[],
  kind: "tongue-matrix" | "mouth-matrix" | "combined-matrix" | "expression-matrix",
): IHumanCaptureActionPlan {
  const frames: IHumanCaptureActionFrame[] = [];
  if (kind === "tongue-matrix") {
    const cameras: IHumanCaptureBodyView[] = HUMAN_CAPTURE_EXPRESSION_VIEWS.filter(
      (view: IHumanCaptureBodyView): boolean => view.name === "front" || view.name === "above",
    );
    for (const action of actions)
      for (const view of cameras)
        frames.push({ action, view, focus: "tongue" });
    return { frames, sweep: [] };
  }
  if (kind !== "combined-matrix") {
    const views: readonly IHumanCaptureBodyView[] =
      kind === "expression-matrix"
        ? HUMAN_CAPTURE_EXPRESSION_VIEWS
        : [
            ...HUMAN_CAPTURE_BODY_VIEWS.filter(
              (view: IHumanCaptureBodyView): boolean => view.name === "front" || view.name === "front-right",
            ),
            ...HUMAN_CAPTURE_EXPRESSION_VIEWS.filter(
              (view: IHumanCaptureBodyView): boolean => view.name !== "front",
            ),
          ];
    for (const action of actions)
      for (const view of views)
        frames.push({ action, view, focus: kind === "mouth-matrix" ? "mouth" : "face" });
    for (const action of actions)
      for (const view of HUMAN_CAPTURE_BODY_VIEWS)
        frames.push({ action, view, focus: "body" });
    return { frames, sweep: [] };
  }
  for (const view of HUMAN_CAPTURE_BODY_VIEWS)
    for (const action of actions) frames.push({ action, view, focus: "body" });
  for (const view of HUMAN_CAPTURE_EXPRESSION_VIEWS)
    for (const action of actions) frames.push({ action, view, focus: "face" });
  // Multiple phrase frames reuse one body pose. Select its regions once.
  const groups: Map<IHumanCaptureAction["sample"]["pose"], IHumanCaptureAction[]> = new Map();
  for (const action of actions) {
    const group: IHumanCaptureAction[] | undefined = groups.get(
      action.sample.pose,
    );
    if (group === undefined) groups.set(action.sample.pose, [action]);
    else group.push(action);
  }
  const clips: IHumanCaptureAction[][] = [...groups.values()];
  const entries: IHumanCapturePoseEntry[] = clips.map(
    (clip: IHumanCaptureAction[]): IHumanCapturePoseEntry => ({
      name: clip[0]!.name,
      joints: clip[0]!.sample.pose.joints,
    }),
  );
  const regions: IHumanCaptureBodyRegion[] = HUMAN_CAPTURE_BODY_REGIONS.filter(
    (region: IHumanCaptureBodyRegion): boolean => region.name !== "face",
  );
  for (const frame of listHumanBodyCloseups(entries, regions))
    for (const action of clips[frame.entryIndex]!)
      frames.push({ action, view: frame.view, focus: frame.region! });
  return {
    frames,
    sweep: entries.map((entry: IHumanCapturePoseEntry, entryIndex: number) => ({
      entry,
      entryIndex,
    })),
  };
}

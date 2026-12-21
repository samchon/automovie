import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanBodyCloseups } from "./listHumanBodyCloseups";

/** Reuse the bilateral regional cameras and the rig's clinical pose entries. */
export function listHumanArmCloseups(
  entries: readonly IHumanCapturePoseEntry[],
): IHumanCaptureBodyFrame[] {
  const frames = listHumanBodyCloseups(entries, HUMAN_CAPTURE_BODY_REGIONS);
  const result: IHumanCaptureBodyFrame[] = [];
  function select(region: string, views: string[], poses: string[]): void {
    for (const pose of poses)
      for (const view of views) {
        const frame = frames.find((candidate) =>
          candidate.entry.name === pose && candidate.region?.name === region &&
          candidate.view.name === view);
        if (!frame) throw new Error(`Missing arm inspection view ${pose} / ${region} / ${view}`);
        result.push(frame);
      }
  }
  select("elbow", ["right", "back-right"], [
    "neutral", "elbow-full-flexion", "forearm-pronated", "forearm-supinated",
  ]);
  select("wrist", ["right", "above"], [
    "neutral", "wrist-flexion", "wrist-extension", "wrist-radial", "wrist-ulnar",
  ]);
  select("hand", ["right", "below"], [
    "neutral", "fist", "hand-spread", "thumb-opposition",
    "finger-curl-index", "finger-curl-middle", "finger-curl-ring", "finger-curl-little",
  ]);
  for (const side of ["right", "left"])
    select(side === "right" ? "axilla" : "left-axilla",
      [`below-front-${side}`, `below-back-${side}`],
      ["neutral", "arm-abducted-twisted", "arms-overhead-twisted"]);
  return result;
}

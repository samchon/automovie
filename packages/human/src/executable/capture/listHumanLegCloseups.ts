import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { captureJointPose } from "./captureJointPose";
import { listHumanBodyCloseups } from "./listHumanBodyCloseups";

/** Compare both limbs at the same flexion, keeping adjacent joints at rest. */
export function listHumanLegCloseups(): IHumanCaptureBodyFrame[] {
  const entries: IHumanCapturePoseEntry[] = [{ name: "neutral", joints: [] }];
  function sweep(bone: "LowerLeg" | "Foot" | "Toes", angles: number[]): void {
    for (const angle of angles)
      entries.push({
        name: `${bone}-flexion-${angle}`,
        joints: [captureJointPose(`right${bone}`, angle), captureJointPose(`left${bone}`, angle)],
      });
  }
  sweep("LowerLeg", [50, 75, 90, 120, 150]);
  sweep("Foot", [-55, 35]);
  sweep("Toes", [-20, 35]);
  const regions = HUMAN_CAPTURE_BODY_REGIONS.filter(({ name }) =>
    /^(left-)?(knee|ankle|foot)$/u.test(name));
  return listHumanBodyCloseups(entries, regions)
    .filter(({ region, view }) => {
      if (!region) return false;
      const side = region.name.startsWith("left-") ? "left" : "right";
      if (view.name === side) return true;
      if (region.name.endsWith("foot")) return view.name === "above" || view.name === "below";
      return view.name === (region.name.endsWith("knee") ? `back-${side}` : "back");
    })
    .sort((a, b) => a.entryIndex - b.entryIndex);
}

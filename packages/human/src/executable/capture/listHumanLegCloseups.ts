import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { captureJointPose } from "./captureJointPose";
import { listHumanBodyCloseups } from "./listHumanBodyCloseups";
import { listHumanHipFlexionFrames } from "./listHumanHipFlexionFrames";

/** Compare isolated flexion on both limbs, then frame the seated kneecaps. */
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
  const compound = entries.length;
  for (const { entry } of listHumanHipFlexionFrames())
    if (entry.joints.length) entries.push(entry);
  const regions = HUMAN_CAPTURE_BODY_REGIONS.filter(({ name }) =>
    name === "groin" || /^(left-)?(knee|ankle|foot)$/u.test(name));
  return listHumanBodyCloseups(entries, regions)
    .filter(({ region, view, entryIndex }) => {
      if (!region) return false;
      if (region.name === "groin") return entryIndex >= compound && view.name === "back";
      const side = region.name.startsWith("left-") ? "left" : "right";
      if (entryIndex >= compound)
        return region.name.endsWith("knee") && (view.name === "front" || view.name === side);
      if (view.name === side) return true;
      if (region.name.endsWith("foot")) return view.name === "above" || view.name === "below";
      return view.name === (region.name.endsWith("knee") ? `back-${side}` : "back");
    })
    .sort((a, b) => a.entryIndex - b.entryIndex);
}

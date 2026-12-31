import type { IEnvironmentInput } from "./IEnvironmentInput";
import { resolveModelControl } from "./resolveModelControl";

/**
 * Collect all authored drive names accepted by `resolveModelControl` for a model
 * (valid public control names first, followed by remaining unshadowed own joint ids)
 * for diagnostic alternatives.
 */
export function modelControlNames(
  model: Pick<IEnvironmentInput.IModel, "joints" | "controls">,
): string[] {
  const jointSet = new Set<string>(model.joints.map((joint) => joint.id));
  const seen = new Set<string>();
  const out: string[] = [];
  if (model.controls) {
    for (const controlName of Object.keys(model.controls)) {
      if (resolveModelControl(model, controlName, jointSet) !== undefined && !seen.has(controlName)) {
        seen.add(controlName);
        out.push(controlName);
      }
    }
  }
  for (const joint of model.joints) {
    if (!seen.has(joint.id) && resolveModelControl(model, joint.id, jointSet) === joint.id) {
      seen.add(joint.id);
      out.push(joint.id);
    }
  }
  return out;
}

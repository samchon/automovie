import type { IEnvironmentInput } from "./IEnvironmentInput";
import { resolveModelControl } from "./resolveModelControl";

/**
 * Resolve a list of authored drive names to own joint ids in the order of `model.joints`,
 * preserving authored-name provenance, missing names, and alias/duplicate collisions.
 */
export function resolveModelControls(
  model: Pick<IEnvironmentInput.IModel, "joints" | "controls">,
  asked: readonly string[] | undefined,
): {
  readonly jointIds: string[];
  readonly byJoint: ReadonlyMap<string, string>;
  readonly missing: readonly { readonly index: number; readonly name: string }[];
  readonly duplicates: readonly { readonly index: number; readonly name: string; readonly target: string }[];
} {
  const jointSet = new Set<string>(model.joints.map((joint) => joint.id));
  const byJoint = new Map<string, string>();
  const missing: { readonly index: number; readonly name: string }[] = [];
  const duplicates: { readonly index: number; readonly name: string; readonly target: string }[] = [];
  for (const [index, name] of (asked ?? []).entries()) {
    const target: string | undefined = resolveModelControl(model, name, jointSet);
    if (target === undefined) {
      missing.push({ index, name });
      continue;
    }
    if (byJoint.has(target)) {
      duplicates.push({ index, name, target });
      continue;
    }
    byJoint.set(target, name);
  }
  const jointIds: string[] = model.joints.flatMap(({ id }) => (byJoint.has(id) ? [id] : []));
  return { jointIds, byJoint, missing, duplicates };
}

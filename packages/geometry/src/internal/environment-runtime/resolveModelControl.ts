import type { IEnvironmentInput } from "./IEnvironmentInput";

/**
 * Resolve an authored drive or joint name on a placed model to its own joint id.
 *
 * Public or slot-mapped control names (`model.controls`) take precedence over private
 * joint ids so a private joint sharing a control name cannot shadow it. Returns
 * `undefined` when `name` matches neither a control targeting an existing joint nor an
 * own joint id.
 */
export function resolveModelControl(
  model: Pick<IEnvironmentInput.IModel, "joints" | "controls">,
  name: string,
  jointIds?: ReadonlySet<string>,
): string | undefined {
  const hasJoint = (id: string): boolean =>
    jointIds ? jointIds.has(id) : model.joints.some((joint) => joint.id === id);
  if (model.controls && Object.hasOwn(model.controls, name)) {
    const target: string | undefined = model.controls[name];
    return target !== undefined && hasJoint(target) ? target : undefined;
  }
  return hasJoint(name) ? name : undefined;
}

export namespace resolveModelControl {
  /**
   * Collect all authored names admitted for a model (public control names targeting an
   * existing joint first, followed by remaining own joint ids) for diagnostic alternatives.
   */
  export function names(
    model: Pick<IEnvironmentInput.IModel, "joints" | "controls">,
  ): string[] {
    const jointSet = new Set<string>(model.joints.map((joint) => joint.id));
    const seen = new Set<string>();
    const out: string[] = [];
    if (model.controls) {
      for (const [controlName, target] of Object.entries(model.controls)) {
        if (jointSet.has(target) && !seen.has(controlName)) {
          seen.add(controlName);
          out.push(controlName);
        }
      }
    }
    for (const joint of model.joints) {
      if (!seen.has(joint.id)) {
        seen.add(joint.id);
        out.push(joint.id);
      }
    }
    return out;
  }

  /**
   * Resolve a list of authored drive names to own joint ids in the order of `model.joints`,
   * preserving authored-name provenance, missing names, and alias/duplicate collisions.
   */
  export function resolveList(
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
}

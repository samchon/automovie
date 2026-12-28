import type { IEnvironmentInput } from "./IEnvironmentInput";

/**
 * Resolve an authored drive or joint name on a placed model to its own joint id.
 *
 * Public or slot-mapped control names (`model.controls`) take precedence over private
 * joint ids so a private joint sharing a control name cannot shadow it. Returns
 * `undefined` when `name` matches neither a control targeting an existing joint nor an
 * unshadowed own joint id.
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

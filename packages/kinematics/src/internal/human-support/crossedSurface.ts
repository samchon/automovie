import type { IHumanAction } from "../human-action/IHumanAction";

/** A transfer that places a hand on a named bounded top. */
export function crossedSurface(part: IHumanAction.Part): string | undefined {
  if (part.type !== "support") return;
  for (const { target, effector } of part.props.contacts ?? []) {
    if (
      effector.type !== "hand" ||
      !target ||
      !("type" in
      target) ||
      target.type !== "proportional"
    )
      continue;
    const patch = target.of;
    if (patch.type === "surfacePatch" && patch.placement.type === "depth" &&
        "type" in patch.of && patch.of.type === "site") return patch.of.entity;
  }
  return;
}

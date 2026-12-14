import type { IHumanJawRig } from "./IHumanJawRig";

/** Jaw motion after appending the fitted speech rows to the facial controls. */
export interface IHumanJawTargetRig extends Pick<
  IHumanJawRig,
  "pivot" | "flexionLimit"
> {
  channels: readonly IHumanJawRig.IMotion[];
}

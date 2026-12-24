import type { IBinding } from "../binding/IBinding";

type IFocus = IBinding["shot"]["focus"];

/** Every mark a focus reads, in the order of time. */
export function focusMarks(focus: IFocus): readonly Exclude<IFocus, { type: "keys" }>[] {
  return focus.type === "keys" ? focus.keys.map((key) => key.focus) : [focus];
}

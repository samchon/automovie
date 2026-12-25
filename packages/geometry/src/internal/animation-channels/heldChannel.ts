import type { IChannelField } from "./IChannelField";

/** State a field that stays as it is while the record plays. */
export function heldChannel(kind: string): IChannelField.IHeld {
  return { type: "held", kind };
}

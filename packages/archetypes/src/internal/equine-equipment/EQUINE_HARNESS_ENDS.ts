import type { IEquineHarnessEndsEntry } from "./IEquineHarnessEndsEntry";

/**
 * The balls a trace or a driving line leaves the horse from, by side: the
 * points of draft at the breast collar's ends, the bit rings, the neck
 * strap's rings and the saddle's terrets. Each is a ball, so a line end names
 * it with the ball's centre, the origin of its own space.
 */
export const EQUINE_HARNESS_ENDS: Readonly<
  Record<"draft" | "bit" | "ring" | "terret", Readonly<IEquineHarnessEndsEntry>>
> = {
  draft: { left: "draft-left", right: "draft-right" },
  bit: { left: "bit-left", right: "bit-right" },
  ring: { left: "ring-left", right: "ring-right" },
  terret: { left: "terret-left", right: "terret-right" },
};

import { HAMMER_HEAD } from "./HAMMER_HEAD";
import { HAND_TOOL_DRAW_GRIP } from "./HAND_TOOL_DRAW_GRIP";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import { PRIMING_WIRE } from "./PRIMING_WIRE";

/** The hold's run on every tool with a handle. */
const HELD = { gripLength: HAND_TOOL_DRAW_GRIP } as const;

/**
 * Sizes a tool takes where its author states none, metres. The grip is the
 * published recommendation and the priming wire's are the manual's; the rest are
 * authored.
 */
export const HAND_TOOL_DEFAULTS: Readonly<
  Record<HandToolDrawKind, Readonly<Partial<Record<HandToolDrawDimension, number>>>>
> = {
  hammer: { ...HELD, headHeight: HAMMER_HEAD, headWidth: 0.028, headSpan: 0.11 },
  saw: { ...HELD, sheet: 0.001 },
  screwdriver: { ...HELD, shankDiameter: 0.006 },
  spoon: { ...HELD, sheet: 0.002 },
  fork: { ...HELD, sheet: 0.002 },
  ladle: { ...HELD, sheet: 0.002 },
  knife: HELD,
  primingWire: { wire: PRIMING_WIRE.wire, ring: PRIMING_WIRE.ring },
};

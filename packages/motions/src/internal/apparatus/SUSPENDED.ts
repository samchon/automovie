import type { ISupport } from "./ISupport";

/** Bar and still rings use the same suspended support. */
export const SUSPENDED: ISupport = {
  effector: "hand",
  kind: "grip",
  interrupts: {
    any: [
      {
        window: { start: "held", end: 1 },
        kind: "inertialize",
        entry: 0,
        keep: ["grip"],
      },
    ],
  },
};

import type { IApparatusSupport } from "./APPARATUS_SUPPORT";

/** Bar and still rings use the same suspended support. */
export const SUSPENDED: IApparatusSupport = {
  effector: "hand",
  kind: "grip",
  ends: "hanging",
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

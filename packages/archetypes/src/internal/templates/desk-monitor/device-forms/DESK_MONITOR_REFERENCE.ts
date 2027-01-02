import { DESK_MONITOR_LAYOUT } from "./DESK_MONITOR_LAYOUT";
import type { AutoMovieArchetypeDeskMonitor } from "../../../../templates/props/AutoMovieArchetypeDeskMonitor";

export const DESK_MONITOR_REFERENCE = {
  single: DESK_MONITOR_LAYOUT,
  dualStand: {
    ...DESK_MONITOR_LAYOUT,
    baseWidth: 0.4,
    baseDepth: 0.26,
    screenGap: 0.02,
    mass: 9,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeDeskMonitor.Kind, Readonly<Partial<Record<AutoMovieArchetypeDeskMonitor.Dimension, number>>>>
>;

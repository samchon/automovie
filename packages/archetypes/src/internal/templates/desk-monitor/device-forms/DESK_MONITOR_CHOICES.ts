import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeDeskMonitor } from "../../../../templates/props/AutoMovieArchetypeDeskMonitor";

export const DESK_MONITOR_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeDeskMonitor.Kind>({
    single: true,
    dualStand: true,
  }),
} as const;

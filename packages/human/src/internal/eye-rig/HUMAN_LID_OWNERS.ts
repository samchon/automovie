import { HUMAN_SURFACE_PARTS } from "../skin-rig/HUMAN_SURFACE_PARTS";

/** Surface owners of the drawn lids, whose chart is `HUMAN_LID_RING`. */
export const HUMAN_LID_OWNERS: ReadonlySet<string> = new Set(
  HUMAN_SURFACE_PARTS.lids!.owners,
);

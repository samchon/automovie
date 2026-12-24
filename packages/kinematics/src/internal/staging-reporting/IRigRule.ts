import type { IRigParts } from "./IRigParts";

/** A relation that a rig states between its own solids. */
export interface IRigRule {
  /** Whether both groups keep a distance, or the first one stays inside the second. */
  readonly type: "apart" | "inside";
  readonly a: IRigParts;
  readonly b: IRigParts;

  /** Metres. */
  readonly gap: number;
  readonly tolerance: number;

  /** Whether it is proven for every pose of the rig, so that no motion can break it. */
  readonly proven: boolean;
}

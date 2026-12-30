import type { IPartSolid } from "./IPartSolid";
import type { PartFinish } from "./PartFinish";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { spanning } from "./spanning";

/**
 * A plank or a pane from the middle of one end to that of the other, the lower one first.
 *
 * @param section Its width and its thickness, which lie along `x` and `z` while it is upright.
 */
export function beamSolid(
  material: IPartSolid["material"],
  section: readonly [width: PartMeasure, thickness: PartMeasure],
  from: PartPoint,
  to: PartPoint,
  options: PartFinish = {},
): IPartSolid {
  return {
    ...options,
    material,
    at: [0, 0, 0],
    shape: { ...spanning(from, to), section: { width: section[0], depth: section[1] } },
  };
}

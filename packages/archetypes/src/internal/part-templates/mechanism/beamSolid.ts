import type { IPartSolid } from "./IPartSolid";
import type { PartFinish } from "./PartFinish";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { boxSolid } from "./boxSolid";
import { plus } from "./plus";
import { spanning } from "./spanning";
import { times } from "./times";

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
  const { length, turn } = spanning(from, to);
  const middle = (axis: 0 | 1 | 2): PartMeasure => times(0.5, plus(from[axis], to[axis]));
  return boxSolid(
    material,
    [section[0], length, section[1]],
    [middle(0), middle(1), middle(2)],
    { ...options, turn },
  );
}

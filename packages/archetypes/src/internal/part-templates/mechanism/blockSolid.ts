import type { IPartSolid } from "./IPartSolid";
import type { PartFinish } from "./PartFinish";
import type { PartPoint } from "./PartPoint";
import { boxSolid } from "./boxSolid";
import { minus } from "./minus";
import { plus } from "./plus";
import { times } from "./times";

/** A box by its two opposite corners, the one with the lesser coordinates first. */
export function blockSolid(
  material: IPartSolid["material"],
  low: PartPoint,
  high: PartPoint,
  options: PartFinish = {},
): IPartSolid {
  return boxSolid(
    material,
    [minus(high[0], low[0]), minus(high[1], low[1]), minus(high[2], low[2])],
    [
      times(0.5, plus(low[0], high[0])),
      times(0.5, plus(low[1], high[1])),
      times(0.5, plus(low[2], high[2])),
    ],
    options,
  );
}

import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { MODEL_CLOSED } from "../MODEL_CLOSED";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import type { IModelRod } from "../shapes/IModelRod";
import { createModelRod } from "../shapes/createModelRod";
import type { IModelBend } from "./IModelBend";

/**
 * The links of a bending bar along its local Y, from its first anchor on: equal
 * ones over what bends, the last of which runs on to the bar's end.
 *
 * @param run The bar's length between its anchors, metres.
 * @throws {Error} If the bar has round ends or is shorter than what bends.
 */
export function linkModelBend(
  bar: IModelRod,
  run: number,
  { declared, links, link }: IModelBend,
): IModelSolid[] {
  if (bar.round === true) throw new Error("a bar that bends has flat ends");
  if (!(declared.length <= run + MODEL_CLOSED))
    throw new Error(
      `it bends over ${declared.length} m and is only ${run} m long`,
    );
  return Array.from({ length: links }, (_: unknown, i: number): IModelSolid => {
    const from: number = i * link;
    const to: number = i === links - 1 ? run : from + link;
    const local: IAutoMovieRigidTransform = {
      position: { x: 0, y: (from + to - run) / 2, z: 0 },
      rotation: MODEL_ORIGIN.rotation,
    };
    return createModelRod(bar, to - from, local);
  });
}

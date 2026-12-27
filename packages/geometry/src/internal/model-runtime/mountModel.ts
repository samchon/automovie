import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IModelMount } from "./IModelMount";
import type { ModelIssues } from "./ModelIssues";

/**
 * Place a model on its wearer, and read what it comes to rest against there.
 *
 * A named part of which the wearer has no solid is told, and the others are met.
 *
 * @param place Where a frame on the target lies in the wearer.
 * @param solidsOf The solids of a part of the wearer in its model frame, or `null` where
 *   none could be read, which has been told.
 */
export function mountModel(
  { frame, clear }: Pick<IModelMount.IPlan, "frame" | "clear">, place: (
    frame: IAutoMovieTransform,
  ) => IAutoMovieTransform,
  solidsOf: ((part: string) => readonly IAutoMoviePhysicalShape[]) | null, issues: ModelIssues,
): Pick<IModelMount, "frame" | "clear"> {
  const at: IAutoMovieTransform = place(frame);
  if (!clear || !solidsOf) return { frame: at };
  const toward: IAutoMovieVector3 = rotateVector(
    place(identity()).rotation,
    clear.toward,
  );
  const solids: IModelMount.IClear["solids"] = clear.parts.flatMap((
    part,
    i,
  ) => {
    const found: readonly IAutoMoviePhysicalShape[] = solidsOf(part);
    if (!found.length)
      issues.tell("model.attachment", "reference", ["attachment", "clear", "parts", i],
        `The wearer has no solid part ${part}, so nothing is met there.`, part);
    return found.map((shape) => ({ part, shape }));
  });
  return {
    frame: at,
    ...(solids.length && { clear: { toward, gap: clear.gap, solids } }),
  };
}

import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";
import { keyModelRise } from "./keyModelRise";
import { placeModelAnchor } from "./placeModelAnchor";

/**
 * Compute how far the model's frame rises for an anchor whose hanging part
 * stands on the floor.
 *
 * `RigidJoint.relative_to` of build123d `fce780c8c0`
 * (`src/build123d/joints.py`) moves a whole compound until one of its joints
 * lies on another object's. Here the compound is what hangs from the anchor, and
 * only the height moves. What hangs is laid once on the floor itself, so its
 * point's height there is how far it is too low.
 *
 * @param hanging The parts from the anchor to the standing one, in laying order.
 * @param lay Builds and places one part; false when it cannot.
 * @returns Whether every part could be laid.
 */
export function raiseModelAnchor(
  context: IModelContext,
  stands: IAutoMovieModelAnchor.IStand,
  hanging: readonly IModelMember[],
  lay: (member: IModelMember) => boolean,
): boolean {
  const key: string = keyModelRise(stands);
  context.rises.set(key, 0);
  const laid: boolean = hanging.every(lay);
  if (laid)
    context.rises.set(key, -placeModelAnchor(context, stands).position.y);
  for (const member of hanging) member.frame = null;
  return laid;
}

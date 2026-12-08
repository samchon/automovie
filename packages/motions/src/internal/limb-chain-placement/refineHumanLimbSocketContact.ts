import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PASSES as REFINE_HUMAN_LIMB_SOCKET_CONTACT_PASSES } from "./refine-human-limb-socket-contact/PASSES";
import { TOLERANCE as REFINE_HUMAN_LIMB_SOCKET_CONTACT_TOLERANCE } from "./refine-human-limb-socket-contact/TOLERANCE";

/**
 * Close the remaining residual at the displayed socket: a projected joint can
 * miss the requested centre even when its orientation has converged. Each pass
 * re-aims the fit by the residual. The refinement stops once the socket lies
 * within `TOLERANCE` (20 micrometres, finer than the contact verdicts), when a
 * pass makes no progress, or after the last pass, and keeps the closest
 * placement.
 *
 * @param anchor Where the socket belongs, world metres.
 * @param contact The socket in the displayed frame, metres.
 * @param point The fit's first target, world metres.
 * @param current The fit at that target.
 * @param fit The fit at a target.
 * @param shown A fit's displayed frame.
 * @returns The closest fit and the target it was fitted at.
 */
export function refineHumanLimbSocketContact<T>(
  anchor: IAutoMovieVector3,
  contact: IAutoMovieVector3,
  point: IAutoMovieVector3,
  current: T,
  fit: (point: IAutoMovieVector3) => T,
  shown: (value: T) => IAutoMovieRigidTransform,
): { target: IAutoMovieVector3; value: T } {
  let nearest = { target: point, value: current };
  let nearestMiss = Infinity;
  for (let i = 0; i < REFINE_HUMAN_LIMB_SOCKET_CONTACT_PASSES; ++i) {
    const { position, rotation } = shown(current);
    const socket = AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    );
    const residual = AutoMovieEngineVector3.subtract(anchor, socket);
    const miss = AutoMovieEngineVector3.length(residual);
    if (miss >= nearestMiss) break;
    nearest = { target: point, value: current };
    nearestMiss = miss;
    if (
      miss < REFINE_HUMAN_LIMB_SOCKET_CONTACT_TOLERANCE ||
      i === REFINE_HUMAN_LIMB_SOCKET_CONTACT_PASSES - 1
    )
      break;
    point = AutoMovieEngineVector3.add(point, residual);
    current = fit(point);
  }
  return nearest;
}

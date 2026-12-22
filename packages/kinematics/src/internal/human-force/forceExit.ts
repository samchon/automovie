import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * The standing place of a body after it has answered a push.
 *
 * @returns The place, undefined for an action without an answer, for a cut before
 *   the body is at rest and for a body that went down.
 */
export function forceExit({ row, force }: IHumanAction): IAutoMovieRigidTransform | undefined {
  const answer = force?.answer;
  if (!answer || answer.fall || row.entry + answer.plan.seconds > row.interval.end) return undefined;
  const { position, heading } = answer.plan.end;
  return { position, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(heading) };
}

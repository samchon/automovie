import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { putDownTargetSocketFrame } from "./putDownTargetSocketFrame";
import { putDownTargetRequireRigid } from "./putDownTargetRequireRigid";

/*
 * Read the socket in world metres at a film second. A receiver that publishes
 * its contacts' displayed frames (a horse's head, a carrier on a moving body)
 * is read there, so the socket follows what moves within the prop; otherwise
 * the prop's rigid frame carries its declared socket.
 */
export function putDownTargetWorldSocket(
  reader: IAutoMovieMotionHumanPropReader,
  id: string,
  seconds: number,
): IAutoMovieRigidTransform {
  const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
    reader.prop.point?.(id, seconds, reader.state?.(seconds) ?? {});
  if (placed?.rotation !== undefined) {
    const moving: IAutoMovieRigidTransform = {
      position: placed.point,
      rotation: placed.rotation,
    };
    putDownTargetRequireRigid(moving, `${reader.prop.subject}.${id}`, seconds);
    return moving;
  }
  const world: IAutoMovieRigidTransform = reader.frame(seconds);
  putDownTargetRequireRigid(world, reader.prop.subject, seconds);
  return AutoMovieEngineRigidTransform.compose(world, putDownTargetSocketFrame(reader, id, seconds));
}

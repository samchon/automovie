import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { prepareCompose, prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { environmentFrame } from "./environmentFrame";

/** Face along the first usable leg in the support layer, preserving the world anchor. */
export function passageFrame(
  start: IAutoMovieVector3,
  end: IAutoMovieVector3,
  stops: readonly (IAutoMovieVector3 | undefined)[],
  layer?: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const local = layer ? prepareLocalPoint(layer) : (point: IAutoMovieVector3) => point;
  const from = local(start);
  let next: IAutoMovieVector3 | undefined;
  for (const stop of stops) {
    if (!stop) continue;
    const candidate = local(stop);
    if (candidate.x === from.x && candidate.z === from.z) continue;
    next = candidate;
    break;
  }
  next ??= local(end);
  const angle: number = atan2Binary64(next.x - from.x, next.z - from.z);
  const frame = environmentFrame(from, angle * 180 / Math.PI);
  return layer ? { position: start, rotation: prepareCompose(layer)(frame).rotation } : frame;
}

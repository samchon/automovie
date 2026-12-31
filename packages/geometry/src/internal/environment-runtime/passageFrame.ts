import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { prepareCompose, prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { heading } from "../vectors/vector3/heading";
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
  const frame = environmentFrame(from, heading({ x: next.x - from.x, z: next.z - from.z }));
  return layer ? { position: start, rotation: prepareCompose(layer)(frame).rotation } : frame;
}

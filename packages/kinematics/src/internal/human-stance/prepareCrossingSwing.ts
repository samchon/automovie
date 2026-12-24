import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
  type AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";

import type { IBearing } from "../human-support/IBearing";
import type { ISupportInput } from "../human-support/ISupportInput";
import { rigSite } from "../performance/retainedRigs";
import type { IStanceTask } from "./IStanceTask";

// The contact schedule already tells us which foot leaves and where it
// lands. Lift it vertically past the lip before transferring it over the
// top. Allocate progress by path length so no speed assumption is needed.
export function prepareCrossingSwing(
  input: ISupportInput, from: IBearing, to: IBearing, height: number, rest: Sampling.IMinimumJerk,
  bearings: readonly IBearing[] = [],
) {
  const a = from.frame, b = to.frame;
  if (!a || !b || from.site !== to.site || !from.site.startsWith("sole") ||
      !(from.part === "leftFoot" || from.part === "rightFoot")) return;
  const ankle = input.bones[Index[from.part]];
  const sole = rigSite(input.rig, input.bones, from.site);
  if (!ankle || !sole) return;
  const lift = ankle.worldPosition.y - sole.position.y;
  const delta = V.subtract(b.position, a.position);
  const travel = Math.hypot(delta.x, delta.z);
  const apex = height + lift;
  const up = apex - a.position.y, down = apex - b.position.y;
  const length = up + travel + down;
  if (
    !(lift > 0 &&
    travel > 0 &&
    up > 0 &&
    down > 0 &&
    Number.isFinite(length))
  )
    return;
  // The through foot must pass between the planted palm and opposite
  // sole. Maximize room on both sides by bisecting their lateral stations.
  // Hold the prescribed approach and exit exactly at the two endpoints.
  const atop = bearings.filter((item) => item.start <= from.end && item.end >= to.start &&
    item.frame?.position.y === height);
  const palm = atop.find((item) => item.part.endsWith("Hand"))?.frame;
  const foot = atop.find((item) => item.part.endsWith("Foot"))?.frame;
  const center = palm &&
    foot &&
    V.addScaled(palm.position, V.subtract(foot.position, palm.position), 0.5);
  const lateral = center &&
    Q.rotateVector(input.root.rotation, { x: 1, y: 0, z: 0 });
  return (u: number): IStanceTask => {
    const arc = u * length;
    const share = rest.share(Math.min(1, Math.max(0, (arc - up) / travel)));
    let position = V.addScaled(a.position, delta, share);
    if (center && lateral) {
      const offset = V.dot(V.subtract(center, position), lateral);
      position = V.addScaled(position, lateral, offset * 4 * u * (1 - u));
    }
    position.y = arc < up ? a.position.y + up * rest.share(arc / up)
      : arc > length - down ? b.position.y + down * rest.share((length - arc) / down) : apex;
    return {
      bearing: to,
      moving: true,
      target: { position, rotation: b.rotation },
    };
  };
}

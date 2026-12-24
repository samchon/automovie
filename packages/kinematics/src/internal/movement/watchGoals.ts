import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieMotionRigidWatch,
  IAutoMovieMotionMoved as Moved,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { retainedPropsOf } from "../performance/retainedProps";

/** Find passage of the trailing point through a fixed, vertical goal mouth. */
export function watchGoals(
  body: Moved.IBody, id: string, radius: number, watches: readonly IAutoMovieMotionRigidWatch[],
  performance?: Reader,
): boolean {
  const props = performance && retainedPropsOf(performance);
  for (const watch of watches) {
    if (watch.type !== "crossing" || watch.bodies.some((name) => name !== id))
      return false;
    if (!watch.bodies.length) continue;
    for (const mouth of watch.mouths) {
      if (mouth.type !== "aperture") return false;
      const goal = props?.declarations.find(
        (prop) => prop.fixed && prop.id === mouth.prop,
      );
      const site = props?.sites.get(mouth.prop)?.get("mouth");
      const clear = props?.apertures?.get(mouth.prop);
      if (!goal || !site || !clear) return false;
      const frame = Rigid.prepareCompose(goal.frame)(site);
      if (frame.rotation.x || frame.rotation.z) return false;
      const local = Rigid.prepareLocalPoint(frame);
      const point = (time: number) => local(body.root!(time).position);
      let low: number = body.start;
      let high: number = body.end;
      // A level no-slip flight and its straight run have monotone depth.
      // Bisect to adjacent film instants, retaining the first wholly inside.
      if (!(point(low).z >= radius && point(high).z <= -radius)) continue;
      for (;;) {
        const mid: number = low + (high - low) / 2;
        if (mid === low || mid === high) break;
        if (point(mid).z > -radius) low = mid;
        else high = mid;
      }
      const p = point(high);
      if (
        Math.abs(p.x) + radius <= clear.width / 2 &&
        p.y >= radius &&
        p.y + radius <= clear.height
      )
        body.instants.push({ name: "cross:" + id + ":" + mouth.prop, time: high });
    }
  }
  body.instants.sort((a, b) => a.time - b.time);
  return true;
}

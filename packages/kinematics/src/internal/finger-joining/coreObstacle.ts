import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IJoiningCore } from "./IJoiningCore";
import type { IJoiningObstacle } from "./IJoiningObstacle";

/** Digits that already lie still, as something that another digit meets. */
export function coreObstacle(
  cores: readonly IJoiningCore[],
  frame?: Frame,
): IJoiningObstacle {
  const place = frame && Rigid.preparePoint(frame);
  const lying: readonly IJoiningCore[] = place
    ? cores.map(({ ends: [a, b], radius }) => ({
        ends: [place(a), place(b)],
        radius,
      }))
    : cores;
  return {
    distance: (a, b) =>
      lying.reduce(
        (least, { ends, radius }) =>
          Math.min(least, Math3.segmentSegmentDistance(a, b, ...ends) - radius),
        Infinity,
      ),
  };
}

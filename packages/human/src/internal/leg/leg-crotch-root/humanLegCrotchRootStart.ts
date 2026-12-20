import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegCrotchFillet,
  IAutoMovieHumanLegCrotchRoot,
  IAutoMovieHumanLimbRootStrip,
} from "@automovie/interface";

import { HUMAN_EVENT_JOIN_RING_TAPER } from "../../root-attachment/event-join-ring/HUMAN_EVENT_JOIN_RING_TAPER";

/**
 * The strip's start at each of the leg's phases: the rounded ring's point
 * with the trunk's jet down across it, turned to the slit's straight fall
 * within the event join's taper of each pinch.
 *
 * @param root The crotch ring the leg takes.
 * @returns One jet per leg phase, per mm of station down.
 */
export function humanLegCrotchRootStart(
  root: IAutoMovieHumanLegCrotchRoot.IRoot,
): IAutoMovieHumanLimbRootStrip.IJet[] {
  const loop: IAutoMovieHumanLegCrotchFillet.ILoop = root.ring;

  const smoother: (u: number) => number = AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;
  return loop.points.map(
    (
      p: AutoMovieVector3Tuple,
      m: number,
    ): IAutoMovieHumanLimbRootStrip.IJet => {
      const w: number = smoother(
        loop.edges[m]! / HUMAN_EVENT_JOIN_RING_TAPER,
      );
      const r: AutoMovieVector3Tuple = loop.rates[m]!;
      const e: AutoMovieVector3Tuple = loop.seconds[m]!;

      return {
        point: p,
        first: [-w * r[0], -1 - w * (r[1] - 1), -w * r[2]],
        second: [w * e[0], w * e[1], w * e[2]],
      };
    },
  );
}

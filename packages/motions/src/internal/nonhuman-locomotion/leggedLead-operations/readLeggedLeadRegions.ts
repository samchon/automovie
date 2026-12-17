import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import type { ILeggedLeadRegion } from "./ILeggedLeadRegion";

/**
 * The trajectory's bending stretches in path order, neighbours of one side
 * merged: a turn bends to the side of its angle, and a clothoid to the side
 * of the larger of its end curvature and the curvature it starts from.
 */
export function readLeggedLeadRegions(
  plan: IAutoMovieMotionTrajectory.IPlan,
): ILeggedLeadRegion[] {
  // A trajectory of legs: the caller refuses a timed trajectory before reading leads.
  const legs: readonly IAutoMovieMotionTrajectory.ILeg[] = (
    plan.trajectory as IAutoMovieMotionTrajectory.ITrajectory
  ).legs;
  const regions: ILeggedLeadRegion[] = [];
  let curvature: number = 0;
  legs.forEach(
    (leg: IAutoMovieMotionTrajectory.ILeg, index: number): void => {
      const span: IAutoMovieMotionTrajectory.ILegSpan = plan.legSpans[index]!;
      let bend: number = 0;
      if (leg.kind === "turn") {
        bend = Math.sign(leg.angle);
        curvature = bend / leg.radius;
      } else if (leg.kind === "clothoid") {
        bend = Math.sign(
          Math.abs(leg.curvature) >= Math.abs(curvature)
            ? leg.curvature
            : curvature,
        );
        curvature = leg.curvature;
      } else curvature = 0;
      if (bend === 0) return;
      const side: IAutoMovieMotionLegged.Lead = bend > 0 ? "left" : "right";
      const last: ILeggedLeadRegion | undefined = regions[regions.length - 1];
      if (last !== undefined && last.side === side && last.to >= span.from)
        last.to = span.from + span.span;
      else regions.push({ from: span.from, to: span.from + span.span, side });
    },
  );
  return regions;
}

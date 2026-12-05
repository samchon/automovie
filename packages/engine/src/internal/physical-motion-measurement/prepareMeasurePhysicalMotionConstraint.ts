import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { preparePhysicalMotionAnchorPoint } from "./preparePhysicalMotionAnchorPoint";

/** Measure an authored goal, distance or bend from prepared displayed-frame witnesses. */
export function prepareMeasurePhysicalMotionConstraint(
  constraint: IAutoMovieMeasurePhysicalMotionConstraint.IConstraint,
): (
  states: Readonly<Record<string, IAutoMoviePhysicalSegmentState>>,
  t: number,
) => number {
  if (constraint.kind === "goal") {
    const point: ReturnType<typeof preparePhysicalMotionAnchorPoint> = preparePhysicalMotionAnchorPoint(
      constraint.point,
    );
    return (states, t): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(point(states), constraint.target(t)),
      );
  }
  const fromPoint: ReturnType<typeof preparePhysicalMotionAnchorPoint> = preparePhysicalMotionAnchorPoint(
    constraint.from,
  );
  const toPoint: ReturnType<typeof preparePhysicalMotionAnchorPoint> = preparePhysicalMotionAnchorPoint(
    constraint.to,
  );
  if (constraint.kind === "distance") {
    const horizontal: boolean = constraint.horizontal === true;
    return (states): number => {
      const displacement: IAutoMovieVector3 =
        AutoMovieEngineVector3.subtract(fromPoint(states), toPoint(states));
      return horizontal
        ? Math.hypot(displacement.x, displacement.z)
        : AutoMovieEngineVector3.length(displacement);
    };
  }
  const pivotPoint: ReturnType<typeof preparePhysicalMotionAnchorPoint> = preparePhysicalMotionAnchorPoint(
    constraint.pivot,
  );
  return (states): number => {
    const pivot: IAutoMovieVector3 = pivotPoint(states);
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      fromPoint(states),
      pivot,
    );
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      toPoint(states),
      pivot,
    );
    if (
    AutoMovieEngineVector3.length(a) <= 0 ||
    AutoMovieEngineVector3.length(b) <= 0
  )
    throw new Error("Degenerate motion audit angle");
    return (
    Math.PI -
    Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          AutoMovieEngineVector3.dot(a, b) /
            (AutoMovieEngineVector3.length(a) *
              AutoMovieEngineVector3.length(b)),
        ),
      ),
    )
  );
  };
}

import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalMotionAnchorPoint } from "./preparePhysicalMotionAnchorPoint";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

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
      lengthVector3(
        subtractVector3(point(states), constraint.target(t)),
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
        subtractVector3(fromPoint(states), toPoint(states));
      return horizontal
        ? Math.hypot(displacement.x, displacement.z)
        : lengthVector3(displacement);
    };
  }
  const pivotPoint: ReturnType<typeof preparePhysicalMotionAnchorPoint> = preparePhysicalMotionAnchorPoint(
    constraint.pivot,
  );
  return (states): number => {
    const pivot: IAutoMovieVector3 = pivotPoint(states);
    const a: IAutoMovieVector3 = subtractVector3(
      fromPoint(states),
      pivot,
    );
    const b: IAutoMovieVector3 = subtractVector3(
      toPoint(states),
      pivot,
    );
    if (
    lengthVector3(a) <= 0 ||
    lengthVector3(b) <= 0
  )
    throw new Error("Degenerate motion audit angle");
    return (
    Math.PI -
    Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          dotVector3(a, b) /
            (lengthVector3(a) *
              lengthVector3(b)),
        ),
      ),
    )
  );
  };
}

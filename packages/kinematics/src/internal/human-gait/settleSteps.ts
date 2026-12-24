import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitBody } from "./IGaitBody";
import type { IGaitRoot } from "./IGaitRoot";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import type { IPressureSpan } from "./IPressureSpan";
import { layPressure } from "./layPressure";
import { measureWeightShift } from "./measureWeightShift";
import { placeLevel } from "./placeLevel";

/**
 * Give a sequence of steps the time to start from rest and to come to rest.
 *
 * @param props.steps Steps whose first foot leaves at zero.
 * @param props.heading The heading at the end.
 * @param props.earliest Reads the second at which the first foot may leave from
 *   the shift's own time, as a beat that fixes the landings does.
 * @returns The same steps after the first weight shift, and the seconds through
 *   the last one.
 */
export function settleSteps(props: {
  entry: IGaitStance;
  body: IGaitBody;
  steps: readonly IGaitStep[];
  heading: number;
  earliest?: (shift: number) => number;
}): { steps: IGaitStep[]; seconds: number } {
  const { entry, body, steps, heading, earliest } = props;
  const feet: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> = {
    ...entry.feet,
  };
  for (const step of steps) feet[step.side] = step.place;
  const middle: IAutoMovieVector3 = V.mean([
    feet.left.position,
    feet.right.position,
  ]);
  const last: IGaitRoot = {
    position: placeLevel(middle, heading, body.root).position,
    heading,
  };
  const landed: number = steps.at(-1)!.land;
  const spans: readonly IPressureSpan[] = layPressure({
    entry,
    steps,
    seconds: landed,
    root: body.root,
    rest: last.position,
  });
  const shift: { first: number; last: number } = measureWeightShift({
    spans,
    body,
    first: entry.root,
    last,
  });
  const first: number = earliest ? earliest(shift.first) : shift.first;
  return {
    steps: steps.map(
      (step: IGaitStep): IGaitStep => ({
        ...step,
        leave: step.leave + first,
        land: step.land + first,
      }),
    ),
    seconds: first + landed + shift.last,
  };
}

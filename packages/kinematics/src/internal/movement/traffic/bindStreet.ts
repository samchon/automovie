import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionError,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionSpacingDriven as Traffic,
} from "@automovie/interface";

import { movementFinding } from "../movementFinding";
import { routeIndex } from "../routeIndex";
import type { ILaneCourse } from "./ILaneCourse";
import type { IStreetSignal } from "./IStreetSignal";
import { prepareLane } from "./prepareLane";
import { prepareMotionTraffic } from "./prepareMotionTraffic";

export function bindStreet(
  occurrence: IAutoMovieMotionOccurrence,
  spacing: Context.IData<Traffic>,
): IAutoMovieMotionMovementOutput {
  const lanes: ILaneCourse[] = [];
  const signals: IStreetSignal[] = [];
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError>[] = [];
  const targets = new Set(
    spacing.lanes.flatMap((lane) => [lane.left, lane.right]),
  );
  for (const [i, source] of spacing.lanes.entries()) {
    const lane = prepareLane(source);
    if (!lane || (!lane.path.straight && targets.has(source.id)))
      errors.push(movementFinding(occurrence, "spacing.lanes." + i + ".trajectory", source.id,
        "Use a forward lane and straight spans for lane-change destinations.", "service"));
    else lanes.push(lane);
  }
  for (const [i, source] of (spacing.signals ?? []).entries()) {
    const { lights } = source;
    if (!lights.length || lights.some(({ time }, j) =>
      !Number.isFinite(time) || (j > 0 && time <= lights[j - 1]!.time)))
      errors.push(movementFinding(occurrence, "spacing.signals." + i + ".lights", lights,
        "Give one or more lights at increasing film times."));
    else signals.push({ ...source, light: (t) => lights[routeIndex(lights, t, (
      key,
    ) => key.time)]!.color });
  }
  if (!errors.length) {
    // AutoMovieCoreMotionTraffic.driver at c86e551a, Treiber (2000) and Kesting (2007).
    const result = prepareMotionTraffic(
      { ...spacing, lanes, signals },
      {
        headway: 1.5,
        gap: 2,
        acceleration: 1.4,
        braking: 2,
        politeness: 0.2,
        threshold: 0.1,
        safe: 4,
        change: 3,
      },
    );
    if (result.success) return { type: "movement", occurrence,
      value: { success: true, value: { bodies: result.value } } };
    const axis: string = result.axis.replace(/\[(\d+)\]/g, ".$1");
    const finding = movementFinding(
      occurrence,
      "spacing." + axis,
      result.value,
      result.fix,
    );
    errors.push({
      ...finding,
      fix: result.fix,
      feasible: result.range
        ? {
            kind: "range",
            minimum: result.range.minimum ?? null,
            maximum: result.range.maximum ?? null,
            unit: result.range.unit,
          }
        : null,
    });
  }
  return {
    type: "movement",
    occurrence,
    value: { success: false, value: null, errors },
  };
}

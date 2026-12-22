import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDriveInput } from "../human-drive/IDriveInput";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";

/**
 * Drive the slider of a carrier along with what is drawn out of it.
 *
 * @returns Null for a carrier whose model has no such joint. Its guide is only the
 *   line that the performance has staged, and nothing on it is seen to move.
 */
export function bindWithdrawDrive(
  model: Pick<IDriveModel, "affordances" | "joints">,
  row: Reader.IAction,
  { from, start, end }: Extract<IHumanAction.Part, { type: "withdraw" }>["props"],
  path: IDriveInput["path"],
): IAutoMovieResult<{ articulation: string; input: IDriveInput } | null, IAutoMovieCompilerFinding, null> {
  const joint = model.joints.find(({ id }) => id === from.slider);
  if (!joint) return { success: true, value: null };
  const [axis] = joint.axes;
  const slide = model.affordances.find(({ id }) => id === from.slide);
  const seat = model.affordances.find(({ id }) => id === from.point);
  const mouth = model.affordances.find(({ id }) => id === from.aperture);
  const travel: number = seat && mouth ? V.distance(seat.frame.translation, mouth.frame.translation) : 0;
  if (joint.kind !== "slider" || joint.axes.length !== 1 || axis?.unit !== "m" || slide?.rides !== from.slider ||
      !seat || !mouth || V.distance(slide.frame.translation, seat.frame.translation) > Film.FILM_RIGID ||
      V.distance(V.addScaled(seat.frame.translation, axis.direction, travel), mouth.frame.translation) > Film.FILM_RIGID)
    return motionFailure("motion.withdraw", "affordance", from.slider, "a slider in metres that takes its socket from the seat to the opening",
      "The carrier's slider does not run along the line of the draw.", [...path, "from", "slider"]);
  return { success: true, value: { articulation: from.slider,
    input: { row, path, minimumJerk: true, keys: [{ time: start, travel: "rest" }, { time: end, travel }] } } };
}

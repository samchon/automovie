import { AutoMovieGeometrySpatialPath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionError,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionSpacingCoupled,
} from "@automovie/interface";

import { bindEntity } from "./bindEntity";
import { movementFinding } from "./movementFinding";
import { prepareEntityClock } from "./prepareEntityClock";

export function bindTrain(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  spacing: Context.IData<IAutoMovieMotionSpacingCoupled>,
): IAutoMovieMotionMovementOutput {
  const { course, members } = spacing;
  const clock = prepareEntityClock({
    type: "entity",
    course: { type: "path", ...course },
  });
  const track = AutoMovieGeometrySpatialPath.prepare(course.path);
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError>[] = [];
  const bodies: IAutoMovieMotionMoved.IBody[] = [];
  if (!clock || !track || !members.length)
    errors.push(movementFinding(occurrence, "spacing", spacing.type, "A consist needs a path, a run and at least one car."));
  let offset: number = 0;
  for (const [i, member] of members.entries()) {
    const { model, length, gap = 0, mount } = member;
    const axis: string = "spacing.members." + i;
    const { id, target, scope } = model;
    const result = request.model.product(
      { id, target, scope },
      { type: "entity" },
    );
    if (!result.success) for (const cause of result.errors)
      errors.push(movementFinding(occurrence, axis + ".model", cause.value, cause.reason, "parameter", cause));
    if (!(length > 0 && gap >= 0 && Number.isFinite(offset + length + gap)))
      errors.push(movementFinding(occurrence, axis, length, "A car needs a positive span and nonnegative gap."));
    else if (clock && track && result.success) {
      const body = bindEntity(
        {
          ...clock,
          source: {
            type: "entity",
            model,
            course: { ...course, type: "path", span: length, mount },
          },
        },
        result.value,
        undefined,
        { track, offset },
      );
      if (body) bodies.push(body);
      else errors.push(movementFinding(occurrence, axis, offset, "The car does not fit its rig or track."));
    }
    offset += length + gap;
  }
  if (track && course.path.closed && offset > track.length)
    errors.push(movementFinding(occurrence, "spacing.members", offset, "The consist overlaps itself on the closed track."));
  return {
    type: "movement",
    occurrence,
    value: errors.length
      ? { success: false, errors, value: null }
      : { success: true, value: { bodies } },
  };
}

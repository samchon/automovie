import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStayBetween,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { readPhaseInstant } from "../../phase-clock/readPhaseInstant";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";

/**
 * Judge that a point lies between two lines across the floor at an instant.
 * Nothing moves to meet it.
 *
 * @param context The occurrence.
 * @param phases The clock that names the instant.
 * @param props The point, a point of each line and the instant.
 * @param path The operand's address, for the findings.
 * @returns A part without motion, or a finding that states how far along the
 *   way the point lies. A point on either line counts as between them.
 */
export function prepareStayBetween<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanPartStayBetween<Instant>["props"],
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const instant: ReturnType<typeof readPhaseInstant> = readPhaseInstant(
    context,
    phases,
    props.time,
    `${path}.props.time`,
  );
  if (!instant.success) return instant;
  const at: number = instant.value;
  const read = (
    target: IAutoMovieMotionFrameTarget,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =>
    prepareReferenceFrameAt(context, { target })(at);
  const from: ReturnType<typeof read> = read(props.from);
  if (!from.success) return from;
  const to: ReturnType<typeof read> = read(props.to);
  if (!to.success) return withContactWarnings(to, from);
  const target: ReturnType<typeof read> = read(props.target);
  if (!target.success) return withContactWarnings(target, from, to);
  const start: IAutoMovieVector3 = floor(from.value);
  const way: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    floor(to.value),
    start,
  );
  const squared: number = AutoMovieCoreVector3.dot(way, way);
  if (!(squared > 0))
    return withContactWarnings(
      refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis: `${path}.props.to`,
        value: props.to,
        reason: "both lines run through one place on the floor",
        fix: "give a point of each line, apart on the floor",
      }, context.offset + at),
      from,
      to,
      target,
    );
  const along: number =
    AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(floor(target.value), start),
      way,
    ) / squared;
  return withContactWarnings<
    IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>
  >(
    along >= 0 && along <= 1
      ? { success: true, value: prepareHumanPart({}) }
      : refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: `${path}.props.target`,
          value: along,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: 1,
            unit: "share of the way between the lines",
          },
          reason: `the point is ${(along * 100).toFixed(0)} % along the way between the lines, outside it`,
          fix: "choose an instant at which the motion brings the point between the lines",
        }, context.offset + at),
    from,
    to,
    target,
  );
}

function floor({ position }: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return { x: position.x, y: 0, z: position.z };
}

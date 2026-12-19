import { AutoMovieCoreGravity, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieConstraintError,
  IAutoMovieErrorLocation,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionPose,
  IAutoMovieMotionRigidBody,
  IAutoMovieMotionRigidTarget,
  IAutoMovieMotionSupportPlane,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import type { IRigidTrack } from "./IRigidTrack";
import { prepareRigidRound } from "./prepareRigidRound";
import { prepareRigidShaft } from "./prepareRigidShaft";

type Finding = Pick<
  IAutoMovieConstraintError,
  "kind" | "path" | "value" | "expected" | "reason" | "fix" | "feasible" | "location"
>;

/**
 * Let one loose body go under gravity, from its stated frame and velocity to
 * the movement's last second.
 *
 * A shaft flies point first and stays in the first target it strikes
 * (`prepareRigidShaft`). A ball, or a body that keeps its attitude, flies,
 * bounces, rolls and slides on the planes (`prepareRigidRound`). A fixed body
 * holds its frame. Before it is let go the body holds its launch frame, and
 * after the last second its last one.
 *
 * What has no service yet is refused by name, not left out: breaks, cloth,
 * wind and watches, a movement ending when its bodies rest, bodies that meet
 * each other, a body leaving a moving entity, an aimed speed, the disc, entity,
 * plate and profile shapes, a wheel's axle, planes under a shaft and targets for
 * any other body.
 *
 * @param movement The rigid movement.
 * @returns Its one body, or the finding.
 */
export function prepareRigidMovement(
  movement: IAutoMovieMotionMovementRigid,
): MovementResult<IAutoMovieMotionMoved> {
  const unserved = (
    field: string,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> =>
    refuseMovement<null>(
      {
        kind: "type",
        path: `$input.${field}`,
        value,
        expected: "a rigid movement the compiler has a service for",
        reason,
        fix,
      },
      null,
    );
  for (const field of ["breaks", "cloth", "wind", "watch"] as const)
    if (movement[field] !== undefined)
      return unserved(
        field,
        movement[field],
        `The compiler has no service for a rigid movement's ${field} yet.`,
        `Leave out ${field}.`,
      );
  const { bodies, end } = movement;
  if (bodies.length === 0) return { success: true, value: { bodies: [] } };
  if (end === undefined)
    return unserved(
      "end",
      end,
      "The compiler has no service yet for a rigid movement that ends when its bodies rest.",
      "State the last film second.",
    );
  if (bodies.length > 1)
    return unserved(
      "bodies",
      bodies.length,
      "The compiler has no service yet for loose bodies that meet each other.",
      "Declare one body to a rigid movement.",
    );

  const body: IAutoMovieMotionRigidBody = bodies[0]!;
  const location: IAutoMovieErrorLocation =
    body.entity === undefined ? {} : { subject: body.entity.id };
  const refuse = (
    finding: Omit<Finding, "location">,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> =>
    refuseMovement<null>({ ...finding, location }, null);
  if ("source" in body.from)
    return refuse({
      kind: "type",
      path: "$input.bodies[0].from",
      value: body.from.site,
      expected: "a world frame",
      reason: "The compiler has no service yet for a body leaving a moving entity.",
      fix: "Give the body's world frame and velocity at the second it is let go.",
    });
  const from: IAutoMovieRigidTransform = body.from;
  if (body.velocity !== undefined && "type" in body.velocity)
    return refuse({
      kind: "type",
      path: "$input.bodies[0].velocity",
      value: body.velocity.speed,
      expected: "a world velocity",
      reason: "The compiler has no service yet for a launch aimed through a point at a speed.",
      fix: "Give the launch velocity in world metres per second.",
    });
  const start: number = body.start ?? 0;
  if (!(end > start))
    return refuse({
      kind: "temporal",
      path: "$input.end",
      value: end,
      feasible: { kind: "range", minimum: start, maximum: null, unit: "s", open: "minimum" },
      expected: "a second after the body is let go",
      reason: "The movement's window is empty.",
      fix: "Give a later end.",
    });
  const velocity: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    body.velocity ?? AutoMovieCoreVector3.create(),
    body.carrier ?? AutoMovieCoreVector3.create(),
  );
  const gravity: IAutoMovieVector3 = AutoMovieCoreGravity.down();
  const horizon: number = end - start;
  const targets: readonly IAutoMovieMotionRigidTarget[] = movement.targets ?? [];
  const planes: readonly IAutoMovieMotionSupportPlane[] = movement.planes ?? [];

  let track: IRigidTrack;
  if (body.fixed === true) {
    const still: IAutoMovieVector3 = AutoMovieCoreVector3.create();
    const held: IAutoMovieMotionFrameSample = {
      transform: from,
      velocity: still,
      angularVelocity: still,
      acceleration: still,
    };
    track = { instants: [], at: () => held };
  } else if (body.shape.type === "shaft") {
    if (planes.length !== 0)
      return refuse({
        kind: "type",
        path: "$input.planes",
        value: planes.length,
        expected: "no planes under a shaft",
        reason: "A shaft meets only the targets it strikes; the compiler has no service for a shaft on a plane yet.",
        fix: "Declare the plane as a target.",
      });
    if (body.spin !== undefined)
      return refuse({
        kind: "type",
        path: "$input.bodies[0].spin",
        value: body.spin,
        expected: "no spin for a shaft",
        reason: "A shaft flies point first and keeps its roll; it takes no spin.",
        fix: "Leave out the spin, and give the roll in the starting rotation.",
      });
    if (AutoMovieCoreVector3.length(velocity) === 0)
      return refuse({
        kind: "range",
        path: "$input.bodies[0].velocity",
        value: velocity,
        expected: "a launch speed",
        reason: "A shaft flies point first along its velocity; at rest it has no point first.",
        fix: "Give the shaft its launch velocity.",
      });
    for (const [i, target] of targets.entries())
      if (targets.findIndex((other) => other.id === target.id) !== i)
        return refuse({
          kind: "type",
          path: `$input.targets[${i}].id`,
          value: target.id,
          expected: "a name no other target has",
          reason: "Two targets share one name in the cues.",
          fix: "Name each target once.",
        });
    track = prepareRigidShaft({
      shape: body.shape,
      from,
      velocity,
      gravity,
      targets,
      horizon,
    });
  } else if (body.shape.type === "round" || body.shape.type === "upright") {
    if (targets.length !== 0)
      return refuse({
        kind: "type",
        path: "$input.targets",
        value: targets.length,
        expected: "no targets for a body that is not a shaft",
        reason: "Only a shaft strikes a target and stays in it.",
        fix: "Declare what the body meets as planes.",
      });
    if (body.shape.type === "round" && body.shape.axis !== undefined)
      return refuse({
        kind: "type",
        path: "$input.bodies[0].shape.axis",
        value: body.shape.axis,
        expected: "a ball",
        reason: "The compiler has no service yet for a wheel's straight travel about its axle.",
        fix: "Leave out the axle to let the body move as a ball.",
      });
    if (body.shape.type === "upright" && body.spin !== undefined)
      return refuse({
        kind: "type",
        path: "$input.bodies[0].spin",
        value: body.spin,
        expected: "no spin for an upright body",
        reason: "An upright body keeps its attitude; it takes no spin.",
        fix: "Leave out the spin, or give the body a turning shape.",
      });
    const rolled: MovementResult<IRigidTrack> = prepareRigidRound({
      shape: body.shape,
      from,
      velocity,
      spin: body.spin,
      gravity,
      planes,
      horizon,
      location,
    });
    if (!rolled.success) return { ...rolled, value: null };
    track = rolled.value;
  } else
    return refuse({
      kind: "type",
      path: "$input.bodies[0].shape.type",
      value: body.shape.type,
      expected: "a shaft, a round or an upright body",
      reason: `The compiler has no service for a loose ${body.shape.type} body yet.`,
      fix: "Declare a shaft, a round or an upright body.",
    });

  const elapsed = (t: number): number => Math.max(0, Math.min(t, end) - start);
  const sample = (t: number): IAutoMovieMotionFrameSample => track.at(elapsed(t));
  const root = (t: number): IAutoMovieRigidTransform => sample(t).transform;
  const moved: IAutoMovieMotionMoved.IBody = {
    ...(body.entity === undefined ? {} : { entity: body.entity }),
    start,
    end,
    cycles: [],
    instants: track.instants.map(({ name, time }) => ({ name, time: start + time })),
    root,
    pose: (t: number): IAutoMovieMotionPose => ({ root: root(t), links: {}, travels: {} }),
    rate: (t: number): IAutoMovieMotionFrameSample => {
      const read: IAutoMovieMotionFrameSample = sample(t);
      if (t >= start && t <= end) return read;
      const still: IAutoMovieVector3 = AutoMovieCoreVector3.create();
      return {
        transform: read.transform,
        velocity: still,
        angularVelocity: still,
        acceleration: still,
      };
    },
  };
  return { success: true, value: { bodies: [moved] } };
}

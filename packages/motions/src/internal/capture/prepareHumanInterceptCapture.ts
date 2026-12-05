import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { portableHumanPropSphere } from "../prop-contact/portableHumanPropSphere";

/** Bind the launch and full world frame required at grip closure. */
export function prepareHumanInterceptCapture(
  reader: IAutoMovieMotionHumanPropReader,
  prop: string,
  meeting: IAutoMovieMotionHumanIntercept.IIntercept,
  time: number,
  start: number,
  hands: number,
): IAutoMovieMotionPropHold.ICapture {
  const shape: IAutoMoviePhysicalShapeSphere | undefined =
    portableHumanPropSphere(reader.prop);
  const grip: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === "grip",
  );
  if (
    hands !== 1 ||
    shape === undefined ||
    reader.prop.body?.drag !== undefined ||
    grip?.kind !== "handle" ||
    grip.grip === "two-hand"
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop,
      reason: "the catch needs a portable drag-free sphere with a one-hand grip",
      fix: "use a spherical sporting ball with a single-hand grip",
    });

  const approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =
    reader.flightApproach?.(time, time);
  const launch: IAutoMovieMotionPropLaunch | undefined =
    reader.flightApproach === undefined
      ? reader.launchAt?.(time)
      : approach?.launch;
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = launch?.sphere;
  if (
    launch === undefined ||
    launch.prop !== prop ||
    sphere === undefined ||
    sphere.radius !== shape.radius ||
    AutoMovieEngineVector3.distance(sphere.centre, shape.transform.position) >
      FLIGHT_POSITION
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "prop",
      value: prop,
      reason: `no matching spherical launch carries the ball at film second ${time}`,
      fix: "solve a meeting while the ball is on its published spherical flight",
    });

  const gripFrame: IAutoMovieRigidTransform = reader.frame(time);
  const incoming: IAutoMovieRigidTransform = approach?.frame ?? gripFrame;
  const matches: IAutoMovieMotionPropHold.ICapture["matches"] =
    (frame: IAutoMovieRigidTransform): boolean =>
      AutoMovieEngineVector3.distance(frame.position, incoming.position) <=
        FLIGHT_POSITION &&
      AutoMovieEngineQuaternion.angle(frame.rotation, incoming.rotation) <=
        FLIGHT_ANGLE;
  if (
    AutoMovieEngineVector3.distance(
      AutoMovieEngineRigidTransform.preparePoint(incoming)(sphere.centre),
      meeting.point,
    ) > FLIGHT_POSITION ||
    !matches(gripFrame)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "prop",
      value: prop,
      reason: `the meeting and grip must agree with the displayed flight at film second ${time}`,
      fix: "align the meeting and grip with the same unobstructed flight",
    });

  return { launch, handContactStart: start, matches };
}

/** World position parity of a staged flight and its capture, metres. */
const FLIGHT_POSITION: number = 1e-6;

/** World rotation parity of a staged flight and its capture, radians. */
const FLIGHT_ANGLE: number = 1e-6;

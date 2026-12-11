import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { portableHumanPropSphere } from "../prop-contact/portableHumanPropSphere";
import { FLIGHT_ANGLE } from "./FLIGHT_ANGLE";
import { FLIGHT_POSITION } from "./FLIGHT_POSITION";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Bind the launch and full world frame required at grip closure. */
export function prepareHumanInterceptCapture(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  prop: string,
  meeting: IAutoMovieMotionHumanIntercept.IIntercept,
  time: number,
  start: number,
  hands: number,
): IAutoMovieResult<IAutoMovieMotionPropHold.ICapture, IAutoMovieMotionError, null> {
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
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: prop,
      reason: "the catch needs a portable drag-free sphere with a one-hand grip",
      fix: "use a spherical sporting ball with a single-hand grip",
    }, time);

  type Flight = readonly [IAutoMovieMotionHumanPropReader.IFlightApproach | undefined, IAutoMovieMotionPropLaunch | undefined];
  const read: ReturnType<typeof readHumanValidation<Flight>> = readHumanValidation(context, (): Flight => {
    const approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined = reader.flightApproach?.(time, time);
    return [approach, reader.flightApproach === undefined ? reader.launchAt?.(time) : approach?.launch];
  }, time - context.offset);
  if (!read.success) return read;
  const [approach, launch]: Flight = read.value;
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = launch?.sphere;
  if (
    launch === undefined ||
    launch.prop !== prop ||
    sphere === undefined ||
    sphere.radius !== shape.radius ||
    AutoMovieEngineVector3.distance(sphere.centre, shape.transform.position) >
      FLIGHT_POSITION
  )
    return refuseHumanMotion({
      kind: "reach",
      axis: "prop",
      value: prop,
      reason: `no matching spherical launch carries the ball at film second ${time}`,
      fix: "solve a meeting while the ball is on its published spherical flight",
    }, time, meeting.point);

  const displayed: ReturnType<typeof readHumanValidation<IAutoMovieRigidTransform>> =
    readHumanValidation(context, () => reader.frame(time), time - context.offset);
  if (!displayed.success) return displayed;
  const gripFrame: IAutoMovieRigidTransform = displayed.value;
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
    return refuseHumanMotion({
      kind: "reach",
      axis: "prop",
      value: prop,
      reason: `the meeting and grip must agree with the displayed flight at film second ${time}`,
      fix: "align the meeting and grip with the same unobstructed flight",
    }, time, meeting.point);

  return { success: true, value: { launch, handContactStart: start, matches } };
}

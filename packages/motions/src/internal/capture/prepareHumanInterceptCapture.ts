import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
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

import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanPropGripSphere } from "../prop-contact/humanPropGripSphere";
import { portableHumanPropSphere } from "../prop-contact/portableHumanPropSphere";
import { FLIGHT_ANGLE } from "./FLIGHT_ANGLE";
import { FLIGHT_POSITION } from "./FLIGHT_POSITION";

interface ICapture {
  caught: IAutoMovieMotionPropHold.ICapture;
  reader: IAutoMovieMotionHumanPropReader;
}

/** Bind the launch and full world frame required at grip closure. */
export function prepareHumanInterceptCapture(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  prop: string,
  meeting: IAutoMovieMotionHumanIntercept.IIntercept,
  time: number,
  start: number,
  hands: number,
): IAutoMovieResult<ICapture, IAutoMovieMotionError, null> {
  const shape: IAutoMoviePhysicalShapeSphere | undefined =
    portableHumanPropSphere(reader.prop);
  const grip: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === "grip",
  );
  const gripSphere: IAutoMovieMotionPropLaunch.ISphere | undefined =
    shape === undefined ? humanPropGripSphere(reader.prop, grip) : undefined;
  if (
    hands !== 1 ||
    (shape === undefined && gripSphere === undefined) ||
    reader.prop.body?.drag !== undefined ||
    grip?.kind !== "handle" ||
    grip.grip === "two-hand"
  )
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: prop,
      reason: "the catch needs a portable drag-free prop with a spherical one-hand grip",
      fix: "use a ball or a round grip matching one spherical collider",
    }, time);

  const read: ReturnType<NonNullable<typeof reader.flightApproach>> | undefined =
    reader.flightApproach?.(time, time);
  if (read?.success === false) return read;
  const approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined = read?.value;
  const owner: ReturnType<typeof readHumanValidation<IAutoMovieMotionPropLaunch | undefined>> =
    readHumanValidation(
      context,
      (): IAutoMovieMotionPropLaunch | undefined =>
        reader.flightApproach === undefined
          ? reader.launchAt?.(time)
          : approach?.launch,
      time - context.offset,
    );
  if (!owner.success) return withContactWarnings(owner, read);
  const launch: IAutoMovieMotionPropLaunch | undefined = owner.value;
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined =
    launch?.sphere ?? gripSphere;
  if (
    launch === undefined ||
    launch.prop !== prop ||
    sphere === undefined ||
    (shape === undefined
      ? launch.sphere !== undefined
      : sphere.radius !== shape.radius ||
        AutoMovieCoreVector3.distance(sphere.centre, shape.transform.position) >
          FLIGHT_POSITION)
  )
    return withContactWarnings(refuseHumanMotion({
      kind: "reach",
      axis: "prop",
      value: prop,
      reason: `no matching spherical launch carries the ball at film second ${time}`,
      fix: "solve a meeting while the ball is on its published spherical flight",
    }, time, meeting.point), read);

  const displayed: ReturnType<typeof readHumanValidation<IAutoMovieRigidTransform>> =
    readHumanValidation(
      context,
      () => reader.frame(time),
      time - context.offset,
    );
  if (!displayed.success) return withContactWarnings(displayed, read);
  const gripFrame: IAutoMovieRigidTransform = displayed.value;
  const incoming: IAutoMovieRigidTransform = approach?.frame ?? gripFrame;
  const matches: IAutoMovieMotionPropHold.ICapture["matches"] =
    (frame: IAutoMovieRigidTransform): boolean =>
      AutoMovieCoreVector3.distance(frame.position, incoming.position) <=
        FLIGHT_POSITION &&
      AutoMovieCoreQuaternion.angle(frame.rotation, incoming.rotation) <=
        FLIGHT_ANGLE;
  if (
    AutoMovieCoreVector3.distance(
      AutoMovieCoreRigidTransform.preparePoint(incoming)(sphere.centre),
      meeting.point,
    ) > FLIGHT_POSITION ||
    !matches(gripFrame)
  )
    return withContactWarnings(refuseHumanMotion({
      kind: "reach",
      axis: "prop",
      value: prop,
      reason: `the meeting and grip must agree with the displayed flight at film second ${time}`,
      fix: "align the meeting and grip with the same unobstructed flight",
    }, time, meeting.point), read);

  // Reuse the admitted sweep for every finger-clearance knot on this
  // flight. Before release and after closure the ordinary owner applies.
  const released: number | undefined = approach?.released;
  const incomingReader: IAutoMovieMotionHumanPropReader =
    approach === undefined || released === undefined
      ? reader
      : {
          ...reader,
          frame: (t: number): IAutoMovieRigidTransform =>
            t < released || t > time
              ? reader.frame(t)
              : t === time
                ? gripFrame
                : approach.sample(t),
        };
  return withContactWarnings(
    {
      success: true,
      value: {
        reader: incomingReader,
        caught: {
          launch,
          handContactStart: start,
          matches,
          ...(gripSphere === undefined ? {} : { gripSphere }),
        },
      },
    },
    read,
  );
}

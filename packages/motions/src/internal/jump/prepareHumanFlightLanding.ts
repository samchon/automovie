import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { fixedFlightSurface } from "../flight/fixedFlightSurface";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootRotation } from "../foot-support/prepareHumanFootRotation";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IFlightLandingFoot } from "./IFlightLandingFoot";
import { flightLandingTouchdown } from "./flightLandingTouchdown";
import { isLevelFlightSupport } from "./isLevelFlightSupport";
import { prepareFlightLandingPart } from "./prepareFlightLandingPart";
import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { refuseFlightLanding } from "./refuseFlightLanding";

/**
 * Read the displayed touchdown and place a level landing on its bearing feet.
 * A foot that touches on its ball with the heel raised, as a push leaves it,
 * lands flat about that ball once the heel lowers.
 */
export function prepareHumanFlightLanding<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  floor: number = 0,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { phases, feet, target }: IAutoMovieMotionHumanFlight.ILand<Instant> = props;
  const start: number = phases.time(props.time);
  const end: number = phases.time(props.end);
  const touch = admitHumanNumericRange("time", start, {
    kind: "range",
    minimum: 0,
    maximum: phases.end,
    unit: "s",
  });
  if (!touch.success) return touch;
  const rest = admitHumanNumericRange("end", end, {
    kind: "range",
    minimum: start,
    maximum: phases.end,
    unit: "s",
    open: "minimum",
  });
  if (!rest.success) return rest;
  const support: ReturnType<typeof fixedFlightSurface> =
    props.on === undefined
      ? { success: true, value: floor }
      : fixedFlightSurface(context, props.on);
  if (!support.success) return support;
  const plane: number = support.value;
  if (props.on !== undefined && target !== undefined)
    for (const site of [target.left, target.right])
      if (
        site?.type === "world" &&
        Math.abs(site.transform.position.y - plane) > AutoMovieCoreFilmTolerance.SITE
      )
        return withContactWarnings(refuseFlightLanding("target", site, "the sole target must be on the named landing surface", context.offset + start), support);
  if (feet === "left" || feet === "right") {
    const other: AutoMovieHumanSide = feet === "left" ? "right" : "left";
    const site: IAutoMovieMotionHumanBase.IFootTargets[AutoMovieHumanSide] | undefined = target?.[feet];
    if (
      target?.[other] !== undefined ||
      (site !== undefined &&
      site.type !== "world")
    )
      return refuseFlightLanding("target", target, "only the landing sole can have a fixed world target", context.offset + start);
    return withContactWarnings(
      prepareHumanFlightOneFootSupport(context, {
        type: "landing",
        start,
        end,
        clockEnd: phases.end,
        side: feet,
        height: site?.transform.position.y ?? plane,
        ...(props.on === undefined ? {} : { on: props.on }),
        ...(site === undefined ? {} : { target: site.transform }),
        ...(props.depth === undefined ? {} : { depth: props.depth }),
      }),
      support,
    );
  }
  if (feet !== "both") return refuseHumanMotion({
    kind: "parameter", axis: "feet", value: feet,
    feasible: { kind: "alternatives", values: ["both"] },
    reason: "the landing needs one bearing foot or both feet together",
    fix: "use one named foot or a simultaneous two-foot landing",
  }, context.offset + start);
  const incoming: ReturnType<typeof flightLandingTouchdown> = withContactWarnings(
    flightLandingTouchdown(context, start),
    support,
  );
  if (!incoming.success) return incoming;
  const { posture, speed } = incoming.value;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    "leftFoot",
    "rightFoot",
    ...(["ballLeft", "ballRight", "heelLeft", "heelRight"] as const).map((
      socket,
    ) => body.surfaces.sockets[socket].bone),
  ])(
    prepareAssembleHumanPosture(body)(posture).pose,
  );
  const leftReading = foot("left");
  if (!leftReading.success) return withContactWarnings(leftReading, incoming);
  const rightReading = foot("right");
  if (!rightReading.success)
    return withContactWarnings(rightReading, incoming, leftReading);
  const left = leftReading.value;
  const right = rightReading.value;
  if (Math.abs(left.height - right.height) > AutoMovieCoreFilmTolerance.SITE)
    return withContactWarnings(refuseFlightLanding("target", left.height - right.height, "both soles must touch the same level plane", context.offset + start), incoming, leftReading, rightReading);
  return withContactWarnings(
    prepareFlightLandingPart(context, {
      start,
      end,
      clockEnd: phases.end,
      posture,
      speed,
      feet: { left, right },
      ...(props.on === undefined ? {} : { on: props.on }),
      ...(props.depth === undefined ? {} : { depth: props.depth }),
    }),
    incoming,
    leftReading,
    rightReading,
  );

  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieResult<IFlightLandingFoot, IAutoMovieMotionError, null> {
    const bone: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")();
    const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, offset),
    );
    const site: IAutoMovieMotionHumanBase.IFootTargets[AutoMovieHumanSide] | undefined = target?.[side];
    if (site !== undefined && site.type !== "world")
      return refuseFlightLanding("target", site, `the ${side} sole needs a fixed world target`, context.offset + start, shown);
    const frame: IAutoMovieRigidTransform = site === undefined
      ? { position: { ...shown, y: plane }, rotation: bone.worldRotation }
      : site.transform;
    if (
      isLevelFlightSupport(frame) &&
      AutoMovieCoreVector3.distance(shown, frame.position) <= AutoMovieCoreFilmTolerance.SITE
    )
      return { success: true, value: {
        ankle: AutoMovieCoreVector3.subtract(
          frame.position,
          AutoMovieCoreQuaternion.rotateVector(frame.rotation, offset),
        ),
        rotation: frame.rotation,
        height: frame.position.y,
      } };
    // A foot still on its ball with the heel raised, as the push left it, touches with the ball and lowers the heel about it.
    const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
    const ball: IAutoMovieVector3 = point(`ball${suffix}`);
    const heel: IAutoMovieVector3 = point(`heel${suffix}`);
    const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(bone.worldRotation),
      AutoMovieCoreVector3.subtract(ball, bone.worldPosition),
    );
    const flat: IAutoMovieQuaternion = site === undefined
      ? prepareHumanFootRotation(humanFootHeading(bone.worldRotation), 0)(0)
      : site.transform.rotation;
    const height: number = site === undefined
      ? plane
      : site.transform.position.y;
    const contact: IAutoMovieVector3 = site === undefined
      ? { ...ball, y: plane }
      : AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.subtract(
            site.transform.position,
            AutoMovieCoreQuaternion.rotateVector(flat, offset),
          ),
          AutoMovieCoreQuaternion.rotateVector(flat, local),
        );
    const ankle: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      contact,
      AutoMovieCoreQuaternion.rotateVector(flat, local),
    );
    const sole: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      ankle,
      AutoMovieCoreQuaternion.rotateVector(flat, offset),
    );
    if (
      !isLevelFlightSupport({ position: sole, rotation: flat }) ||
      AutoMovieCoreVector3.distance(ball, contact) > AutoMovieCoreFilmTolerance.SITE ||
      Math.abs(sole.y - height) > AutoMovieCoreFilmTolerance.SITE ||
      heel.y < height - AutoMovieCoreFilmTolerance.SITE
    )
      return refuseFlightLanding("target", frame.position, `the displayed ${side} sole, or its ball with the heel raised, must arrive on a level world target`, context.offset + start, ball);
    return {
      success: true,
      value: {
        ankle,
        rotation: flat,
        height,
        touch: { contact, rotation: bone.worldRotation, ball: local },
      },
    };
  }

  function point(
    socket: `${"ball" | "heel"}${"Left" | "Right"}`,
  ): IAutoMovieVector3 {
    const frame: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[socket];
    return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieCoreBoneIndex[frame.bone]]!,
    );
  }
}

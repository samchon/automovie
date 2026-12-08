import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootRotation } from "../foot-support/prepareHumanFootRotation";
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
  plane: number = 0,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, feet, target }: IAutoMovieMotionHumanFlight.ILand<Instant> = props;
  const start: number = phases.time(props.time);
  const end: number = phases.time(props.end);
  AutoMovieMotionHumanRefusal.Bound.within("time", start, 0, phases.end, "s");
  AutoMovieMotionHumanRefusal.Bound.within(
    "end",
    end,
    start,
    phases.end,
    "s",
    "minimum",
  );
  if (feet === "left" || feet === "right") {
    const other: AutoMovieHumanSide = feet === "left" ? "right" : "left";
    const site: IAutoMovieMotionHumanBase.IFootTargets[AutoMovieHumanSide] | undefined = target?.[feet];
    if (target?.[other] !== undefined || (site !== undefined && site.type !== "world"))
      throw refuseFlightLanding("target", target, "only the landing sole can have a fixed world target");
    return prepareHumanFlightOneFootSupport(context, {
      type: "landing",
      start,
      end,
      clockEnd: phases.end,
      side: feet,
      height: site?.transform.position.y ?? plane,
      ...(site === undefined ? {} : { target: site.transform }),
      ...(props.depth === undefined ? {} : { depth: props.depth }),
    });
  }
  AutoMovieMotionHumanRefusal.Bound.one("feet", feet, ["both"]);
  const { posture, speed } = flightLandingTouchdown(context, start);
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    "leftFoot",
    "rightFoot",
    ...(["ballLeft", "ballRight", "heelLeft", "heelRight"] as const).map((socket) => body.surfaces.sockets[socket].bone),
  ])(
    prepareAssembleHumanPosture(body)(posture).pose,
  );
  const left: IFlightLandingFoot = foot("left");
  const right: IFlightLandingFoot = foot("right");
  if (Math.abs(left.height - right.height) > AutoMovieEngineFilmTolerance.SITE)
    throw refuseFlightLanding("target", left.height - right.height, "both soles must touch the same level plane");
  return prepareFlightLandingPart(context, {
    start,
    end,
    clockEnd: phases.end,
    posture,
    speed,
    feet: { left, right },
    ...(props.depth === undefined ? {} : { depth: props.depth }),
  });

  function foot(side: AutoMovieHumanSide): IFlightLandingFoot {
    const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")();
    const shown: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, offset),
    );
    const site: IAutoMovieMotionHumanBase.IFootTargets[AutoMovieHumanSide] | undefined = target?.[side];
    if (site !== undefined && site.type !== "world")
      throw refuseFlightLanding("target", site, `the ${side} sole needs a fixed world target`);
    const frame: IAutoMovieRigidTransform = site === undefined
      ? { position: { ...shown, y: plane }, rotation: bone.worldRotation }
      : site.transform;
    if (isLevelFlightSupport(frame) && AutoMovieEngineVector3.distance(shown, frame.position) <= AutoMovieEngineFilmTolerance.SITE)
      return {
        ankle: AutoMovieEngineVector3.subtract(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
        ),
        rotation: frame.rotation,
        height: frame.position.y,
      };
    // A foot still on its ball with the heel raised, as the push left it, touches with the ball and lowers the heel about it.
    const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
    const ball: IAutoMovieVector3 = point(`ball${suffix}`);
    const heel: IAutoMovieVector3 = point(`heel${suffix}`);
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(bone.worldRotation),
      AutoMovieEngineVector3.subtract(ball, bone.worldPosition),
    );
    const flat: IAutoMovieQuaternion = site === undefined
      ? prepareHumanFootRotation(humanFootHeading(bone.worldRotation), 0)(0)
      : site.transform.rotation;
    const height: number = site === undefined
      ? plane
      : site.transform.position.y;
    const contact: IAutoMovieVector3 = site === undefined
      ? { ...ball, y: plane }
      : AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(
            site.transform.position,
            AutoMovieEngineQuaternion.rotateVector(flat, offset),
          ),
          AutoMovieEngineQuaternion.rotateVector(flat, local),
        );
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      contact,
      AutoMovieEngineQuaternion.rotateVector(flat, local),
    );
    const sole: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineQuaternion.rotateVector(flat, offset),
    );
    if (
      !isLevelFlightSupport({ position: sole, rotation: flat }) ||
      AutoMovieEngineVector3.distance(ball, contact) > AutoMovieEngineFilmTolerance.SITE ||
      Math.abs(sole.y - height) > AutoMovieEngineFilmTolerance.SITE ||
      heel.y < height - AutoMovieEngineFilmTolerance.SITE
    )
      throw refuseFlightLanding("target", frame.position, `the displayed ${side} sole, or its ball with the heel raised, must arrive on a level world target`);
    return {
      ankle,
      rotation: flat,
      height,
      touch: { contact, rotation: bone.worldRotation, ball: local },
    };
  }

  function point(socket: `${"ball" | "heel"}${"Left" | "Right"}`): IAutoMovieVector3 {
    const frame: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[socket];
    return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieEngineBoneIndex[frame.bone]]!,
    );
  }
}

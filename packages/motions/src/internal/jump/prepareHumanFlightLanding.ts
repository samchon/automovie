import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IFlightLandingFoot } from "./IFlightLandingFoot";
import { flightLandingTouchdown } from "./flightLandingTouchdown";
import { isLevelFlightSupport } from "./isLevelFlightSupport";
import { prepareFlightLandingPart } from "./prepareFlightLandingPart";
import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { refuseFlightLanding } from "./refuseFlightLanding";

/** Read the displayed touchdown and place a level landing on its bearing feet. */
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
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, ["leftFoot", "rightFoot"])(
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
    if (!isLevelFlightSupport(frame) || AutoMovieEngineVector3.distance(shown, frame.position) > AutoMovieEngineFilmTolerance.SITE)
      throw refuseFlightLanding("target", frame.position, `the displayed ${side} sole must arrive on a level world target`);
    return {
      ankle: AutoMovieEngineVector3.subtract(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
      ),
      rotation: frame.rotation,
      height: frame.position.y,
    };
  }
}

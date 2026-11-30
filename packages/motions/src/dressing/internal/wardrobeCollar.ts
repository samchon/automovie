import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { CoatPartnerData } from "./CoatPartnerData";

/*
 * The same collar frame serves the dresser who holds a jacket and the
 * performer who threads its sleeve without a dependency on the dresser.
 */
export function wardrobeCollar(
  context: IAutoMovieMotionHumanActionContext,
  entity: string = context.subject,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "root", entity },
    seconds: 0,
  }).rotation;
  const shoulder = (
    link: "leftUpperArm" | "rightUpperArm",
  ): IAutoMovieVector3 =>
    AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", entity, link },
      seconds: 0,
    }).position;
  return {
    position: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.lerp(
        shoulder("leftUpperArm"),
        shoulder("rightUpperArm"),
        0.5,
      ),
      AutoMovieEngineQuaternion.rotateVector(rotation, CoatPartnerData.COLLAR),
    ),
    rotation,
  };
}

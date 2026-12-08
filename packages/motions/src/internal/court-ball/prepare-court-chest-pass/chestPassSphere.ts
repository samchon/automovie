import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanCustody,
} from "../../../authoring/AutoMovieMotionHumanCustody";
import {
  AutoMovieMotionHumanFrame,
} from "../../../authoring/AutoMovieMotionHumanFrame";
import { unsuitablePassBall } from "./unsuitablePassBall";

/** Admit a held sphere whose centre is also a named reach effector. */
export function chestPassSphere(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMoviePhysicalShapeSphere {
  if (
    !AutoMovieMotionHumanFrame.affords(context, {
      prop: subject,
      ball: true,
      sites: ["grip"],
      time: 0,
    })
  )
    throw unsuitablePassBall(subject);
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(context.prop(subject).prop, "grip");
  if (sphere === undefined) throw unsuitablePassBall(subject);
  return sphere;
}

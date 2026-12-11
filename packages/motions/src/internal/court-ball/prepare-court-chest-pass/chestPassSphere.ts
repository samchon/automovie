import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResult,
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
): IAutoMovieResult<IAutoMoviePhysicalShapeSphere, IAutoMovieMotionError, null> {
  if (
    !AutoMovieMotionHumanFrame.affords(context, {
      prop: subject,
      ball: true,
      sites: ["grip"],
      time: 0,
    })
  )
    return unsuitablePassBall(subject, context.entry.time);
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(context.prop(subject).prop, "grip");
  return sphere === undefined
    ? unsuitablePassBall(subject, context.entry.time)
    : { success: true, value: sphere };
}

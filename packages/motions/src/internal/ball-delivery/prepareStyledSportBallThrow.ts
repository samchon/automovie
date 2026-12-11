import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanDominance,
} from "../../authoring";
import type { IStyledSportBallThrow } from "./IStyledSportBallThrow";
import { prepareHeldThrow } from "./prepareHeldThrow";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Compose a planted sport-ball delivery from a style and an aim point: the
 * held delivery (`prepareHeldThrow`) of one rigid portable sphere, its centre
 * passing through the target.
 */
export function prepareStyledSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IStyledSportBallThrow>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { ball, style, target }: IStyledSportBallThrow = context.params;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.side,
  );
  const prop: IAutoMovieMotionHumanPropReader = context.prop(ball);
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(prop.prop);
  if (sphere === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "a styled delivery requires one rigid portable sphere",
      fix: "name a held spherical sports ball",
    });
  return prepareHeldThrow(context, {
    side,
    prop: ball,
    point: sphere.transform.position,
    style,
    target: () => target,
  });
}

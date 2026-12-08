import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTemplate,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
} from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law";
import type {
  AutoMovieMotionHumanThrowing,
} from "../../sport/AutoMovieMotionHumanThrowing";
import type { IStyledSportBallThrow } from "./IStyledSportBallThrow";
import { DELIVERY } from "./prepare-styled-sport-ball-throw/DELIVERY";
import type { IDelivery } from "./prepare-styled-sport-ball-throw/IDelivery";

/** Compose a planted sport-ball delivery from a style and an aim point. */
export function prepareStyledSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IStyledSportBallThrow>,
  deliver: IAutoMovieMotionHumanTemplate<AutoMovieMotionHumanThrowing.IThrow>,
): IAutoMovieMotionHumanPrepared {
  const { side, ball, style, target }: IStyledSportBallThrow = context.params;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(ball);
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(prop.prop);
  if (sphere === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "a styled delivery requires one rigid portable sphere",
      fix: "name a held spherical sports ball",
    });

  const row: IDelivery = DELIVERY[style];
  const { release, centre }: IAutoMovieMotionHumanCustody.IWristReleaseFrame =
    AutoMovieMotionHumanCustody.wristRelease(context, {
      prop: ball,
      side,
      landmark: row.wrist,
      point: sphere.transform.position,
    });
  const velocity: IAutoMovieVector3 | undefined =
    AutoMovieMotionHumanCustody.prepareElevationAim(row.elevation)(
      centre,
      target,
    );
  if (velocity === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: `the ball released at ${row.elevation} degrees cannot reach this point`,
      fix: "use a lower aim point ahead of the release",
    });
  return deliver({
    ...context,
    params: {
      side,
      ball,
      release,
      velocity,
      deliver: row.deliver,
      recover: 0.55,
      follow: AutoMovieMotionHumanFrame.distance(context, "arm", 0.12),
    },
  });
}

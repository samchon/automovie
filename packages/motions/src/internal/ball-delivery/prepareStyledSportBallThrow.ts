import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanDominance,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanVariation,
} from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law";
import { reportHumanVariations } from "../seeded-variation/reportHumanVariations";
import { throwingThrowObject } from "../throwing/throwingThrowObject";
import type { IStyledSportBallThrow } from "./IStyledSportBallThrow";
import { DELIVERY } from "./prepare-styled-sport-ball-throw/DELIVERY";
import type { IDelivery } from "./prepare-styled-sport-ball-throw/IDelivery";

/**
 * Compose a planted sport-ball delivery from a style and an aim point. The
 * performer's skill and the take's draws vary the release angle, the time to
 * release and where the wrist releases; the aim is solved from the varied
 * release, so the ball still passes through the target.
 */
export function prepareStyledSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IStyledSportBallThrow>,
): IAutoMovieMotionHumanPrepared {
  const { ball, style, target }: IStyledSportBallThrow = context.params;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.side,
  );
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
  // The release angle's trial spread at this skill, drawn as a bounded
  // offset about the style's angle, so feasibility is judged on the angle.
  const spread: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: row.spread });
  const tilt: IAutoMovieMotionHumanVariation.IOffsetted =
    AutoMovieMotionHumanVariation.offset(context, {
      key: `throwBall.${style}.elevation`,
      deviation: spread.value,
      bound: row.bound,
      dimensions: 1,
    });
  const deliver: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: row.deliver });
  // Where the wrist releases scatters as an aimed hand's endpoint over the
  // arm's reach, within a tenth of the arm.
  const arm: number = AutoMovieMotionHumanFrame.distance(context, "arm", 1);
  const accurate: IAutoMovieMotionHumanVariation.IAccurate =
    AutoMovieMotionHumanVariation.accuracy(context, {
      distance: arm,
      target: 0,
    });
  const shift: IAutoMovieMotionHumanVariation.IOffsetted =
    AutoMovieMotionHumanVariation.offset(context, {
      key: `throwBall.${style}.wrist`,
      deviation: accurate.scatter,
      bound: 0.1 * arm,
      dimensions: 3,
    });
  const { release, centre }: IAutoMovieMotionHumanCustody.IWristReleaseFrame =
    AutoMovieMotionHumanCustody.wristRelease(context, {
      prop: ball,
      side,
      landmark: {
        x: row.wrist.x + shift.offset[0]! / arm,
        y: row.wrist.y + shift.offset[1]! / arm,
        z: row.wrist.z + shift.offset[2]! / arm,
      },
      point: sphere.transform.position,
    });
  // The style's angle clears the line to the target by more than the
  // offset's bound, so the varied angle reaches wherever the nominal does.
  if (
    AutoMovieMotionHumanCustody.prepareElevationAim(
      row.elevation - row.bound,
    )(centre, target) === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: `a ball released at ${row.elevation - row.bound} to ${row.elevation + row.bound} degrees, the ${style} delivery's angles, cannot reach this point`,
      fix: "use a lower aim point ahead of the release, or a style with a higher release angle",
    });
  const velocity: IAutoMovieVector3 =
    AutoMovieMotionHumanCustody.prepareElevationAim(
      row.elevation + tilt.offset[0]!,
    )(centre, target)!;
  return throwingThrowObject(
    {
      ...context,
      params: {
        side,
        ball,
        release,
        velocity,
        deliver: deliver.value,
        recover: 0.55,
        follow: AutoMovieMotionHumanFrame.distance(context, "arm", 0.12),
      },
    },
    [
      reportHumanVariations([
        spread.use,
        tilt.use,
        deliver.use,
        ...accurate.uses,
        shift.use,
      ]),
    ],
  );
}

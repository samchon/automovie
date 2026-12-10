import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanVariation,
} from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law";
import { reportHumanVariations } from "../seeded-variation/reportHumanVariations";
import { throwingThrowObject } from "../throwing/throwingThrowObject";
import type { IStyledSportBallThrow } from "./IStyledSportBallThrow";
import { DELIVERY } from "./prepare-styled-sport-ball-throw/DELIVERY";
import type { IDelivery } from "./prepare-styled-sport-ball-throw/IDelivery";

/** A planted one-handed delivery of a held rigid prop. */
export interface IHeldThrow {
  /** The throwing hand, which holds `prop` alone. */
  side: AutoMovieHumanSide;
  /** The held prop that flies. */
  prop: string;
  /** The point of the prop, in its own frame, that passes the target. */
  point: IAutoMovieVector3;
  /** The delivery's style: its release landmark, angle and clock. */
  style: IStyledSportBallThrow["style"];
  /** The release angle above the horizontal, degrees; the style's when absent. */
  elevation?: number;
  /** The world point the prop's `point` passes, read at the release second. */
  target: (t: number) => IAutoMovieVector3;
}

/**
 * Compose a planted delivery of a held prop from a style and an aim point.
 * The performer's skill and the take's draws vary the release angle, the time
 * to release and where the wrist releases; the aim is solved from the varied
 * release, so the prop still passes through the target.
 */
export function prepareHeldThrow(
  context: IAutoMovieMotionHumanActionContext,
  props: IHeldThrow,
): IAutoMovieMotionHumanPrepared {
  const { side, prop, point, style }: IHeldThrow = props;
  const row: IDelivery = DELIVERY[style];
  const elevation: number = props.elevation ?? row.elevation;
  // The release angle's trial spread at this skill, drawn as a bounded
  // offset about the nominal angle, so feasibility is judged on the angle.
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
      prop,
      side,
      landmark: {
        x: row.wrist.x + shift.offset[0]! / arm,
        y: row.wrist.y + shift.offset[1]! / arm,
        z: row.wrist.z + shift.offset[2]! / arm,
      },
      point,
    });
  const target: IAutoMovieVector3 = props.target(deliver.value);
  // The nominal angle clears the line to the target by more than the
  // offset's bound, so the varied angle reaches wherever the nominal does.
  if (
    AutoMovieMotionHumanCustody.prepareElevationAim(elevation - row.bound)(
      centre,
      target,
    ) === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: `a ${prop} released at ${elevation - row.bound} to ${elevation + row.bound} degrees, the ${style} delivery's angles, cannot reach this point`,
      fix: "use a lower aim point ahead of the release, or a higher release angle",
    });
  const velocity: IAutoMovieVector3 =
    AutoMovieMotionHumanCustody.prepareElevationAim(
      elevation + tilt.offset[0]!,
    )(centre, target)!;
  return throwingThrowObject(
    {
      ...context,
      params: {
        side,
        ball: prop,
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

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IBallCourtSphere } from "./IBallCourtSphere";
import { holdsCourtBall } from "./holdsCourtBall";

/** Admit the held sphere and preserve the collider centre when it is launched. */
export function ballCourtSphere(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  hands: readonly AutoMovieHumanSide[],
): IBallCourtSphere {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  if (
    !hands.some(
      (side: AutoMovieHumanSide): boolean =>
        context.entry.holds[side] === subject,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: subject,
      reason: "a court release needs the ball already held by a releasing hand",
      fix: "pick up or catch the ball before releasing it, or choose its holding hand",
    });
  const shape: IAutoMoviePhysicalShape | undefined = reader.prop.shapes?.[0];
  if (
    !holdsCourtBall(context, subject) ||
    shape?.kind !== "sphere"
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: subject,
      reason: "a court release needs one portable spherical prop",
      fix: "give the held ball's subject with its spherical collider",
    });
  const body: IAutoMovieMotionHumanPropReader["prop"]["body"] =
    reader.prop.body;
  const friction: number | null | undefined =
    body?.kineticFriction ?? body?.friction;
  return {
    reader,
    sphere: {
      radius: shape.radius,
      centre: shape.transform.position,
      // An underside-height drop determines normal restitution only. Use
      // no tangential loss in that provisional isolated court-ball fixture.
      ...(body?.restitution !== undefined &&
      (friction === null || friction === undefined)
        ? { tangentialFriction: 0 }
        : {}),
    },
  };
}

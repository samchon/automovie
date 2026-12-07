import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

import { portableHumanPropSphere } from "../prop-contact/portableHumanPropSphere";

/**
 * The sphere a launched ball flies as: the one sphere collider of a portable
 * prop, about its prop-local centre, with no tangential loss for a ball that
 * declares a restitution but no friction (as the performance bounces it);
 * none for any other prop.
 */
export function sphered(
  prop: IAutoMovieMotionHumanProp,
): IAutoMovieMotionPropLaunch.ISphere | undefined {
  const shape = portableHumanPropSphere(prop);
  if (shape === undefined) return undefined;
  const body: IAutoMovieMotionHumanProp["body"] = prop.body;
  const friction: number | null | undefined =
    body?.kineticFriction ?? body?.friction;
  return {
    radius: shape.radius,
    centre: shape.transform.position,
    ...(body?.restitution !== undefined &&
    (friction === null || friction === undefined)
      ? { tangentialFriction: 0 }
      : {}),
  };
}

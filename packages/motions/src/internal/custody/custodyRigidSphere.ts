import type {
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieTransform,
} from "@automovie/interface";

import { portableHumanPropSphere } from "../prop-contact/portableHumanPropSphere";

/**
 * Read a single portable rigid sphere, optionally with a centred grip and no drag.
 */
export function custodyRigidSphere(
  prop: IAutoMovieMotionHumanProp,
  centreSite: (string) | undefined,
): IAutoMoviePhysicalShapeSphere | undefined {
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    portableHumanPropSphere(prop);
  if (sphere === undefined || prop.soft !== undefined) return undefined;
  if (centreSite === undefined) return sphere;
  const centre: IAutoMovieTransform["translation"] | undefined =
    prop.affordances?.find(({ id }) => id === centreSite)?.frame.translation;
  return prop.body?.drag === undefined &&
    centre !== undefined &&
    centre.x === sphere.transform.position.x &&
    centre.y === sphere.transform.position.y &&
    centre.z === sphere.transform.position.z
    ? sphere
    : undefined;
}

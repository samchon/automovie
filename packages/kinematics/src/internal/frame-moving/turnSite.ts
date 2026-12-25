import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Turn a frame of a site to one of the places at which that site fits alike.
 *
 * The turn goes about the axis of the site, so a frame that stands beside the site goes around with it.
 *
 * @param number Which of these places, counted from the one that is drawn, below `placesOfSite`.
 */
export function turnSite(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
  number: number,
): IAutoMovieResolvedFrame {
  if (number === 0 || frame.type === "derived" || frame.site === -1)
    return frame;
  const { on, turns }: IAutoMovieRigSite = staging.bodies[frame.body]!.rig.rig.sites![frame.site]!;
  if (turns === undefined) return frame;
  const turned: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(turns.about)(
      (360 * number) / turns.count,
    ),
  };
  // A frame on a loose part is stated in its site already, and any other one in the link.
  if (on.type === "loose")
    return { ...frame, transform: AutoMovieGeometryRigidTransform.prepareCompose(turned)(frame.transform) };
  const inSite: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(on.frame)(
    frame.transform,
  );
  return {
    ...frame,
    transform: AutoMovieGeometryRigidTransform.prepareCompose(on.frame)(
      AutoMovieGeometryRigidTransform.prepareCompose(turned)(inSite),
    ),
  };
}

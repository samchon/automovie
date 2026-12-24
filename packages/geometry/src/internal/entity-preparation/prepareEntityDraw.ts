import type {
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieMotionPose,
} from "@automovie/interface";

import { prepareEntityDrawFromLinks } from "./prepareEntityDrawFromLinks";

/** Prepare the pose reader that projects each resolved model-local link. */
export function prepareEntityDraw<Link extends string, Site extends string>(
  model: IAutoMovieModel,
  prepared: IAutoMovieEntity.IPrepared<Link, Site>,
): (pose: IAutoMovieMotionPose<Link>) => IAutoMovieModel {
  const root = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const rest = prepared.pose({
    root,
    links: {},
    travels: {},
  });
  const draw = prepareEntityDrawFromLinks(model, prepared.entity, rest.links);
  return (pose: IAutoMovieMotionPose<Link>): IAutoMovieModel =>
    draw(prepared.pose({
      root,
      links: pose.links,
      travels: pose.travels,
    }).links);
}

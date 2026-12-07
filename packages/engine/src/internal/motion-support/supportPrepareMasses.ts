import type {
  IAutoMovieLinkBody,
  IAutoMovieMotionSupport,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint as spatialFramePreparePoint } from "../motion-frame/spatial-frame/preparePoint";
import type { ILinkMass } from "./ILinkMass";

/**
 * Prepare the placement of link mass centres in world space.
 */
export function supportPrepareMasses<Link extends string>(
  bodies: readonly IAutoMovieLinkBody<Link>[],
): (
  frame: (link: Link) => IAutoMovieTransform,
) =>
  | IAutoMovieMotionSupport.ISuccess<IAutoMovieMotionSupport.IMass[]>
  | IAutoMovieMotionSupport.IFailure {
  const placed: ILinkMass<Link>[] = [];
  for (const body of bodies) {
    if (body.body.mass === 0) continue;
    const centre: IAutoMovieVector3 | null = body.body.centerOfMass;
    if (centre === null) {
      const link: Link = body.link;
      return (): IAutoMovieMotionSupport.IFailure => ({
        success: false,
        reason: `the body of link ${link} declares no centre of mass`,
      });
    }
    placed.push({
      link: body.link,
      mass: body.body.mass,
      centre: { ...centre },
    });
  }
  return (
    frame: (link: Link) => IAutoMovieTransform,
  ):
    | IAutoMovieMotionSupport.ISuccess<IAutoMovieMotionSupport.IMass[]>
    | IAutoMovieMotionSupport.IFailure => {
    const value: IAutoMovieMotionSupport.IMass[] = placed.map(
      ({ link, mass, centre }): IAutoMovieMotionSupport.IMass => ({
        mass,
        centre: spatialFramePreparePoint(frame(link))(centre),
      }),
    );
    return { success: true, value };
  };
}

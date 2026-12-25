import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { rigidFrame } from "../frame-moving/rigidFrame";

/** The link or the loose part that carries a frame alone, or `null` for the world and for a frame that is made of several. */
export function partOfFrame(
  { bodies }: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): AutoMoviePhysicsLooseSimulation.IPart | null {
  if (frame.type === "loose")
    return { body: frame.body, link: null, loose: bodies[frame.body]!.rig.sites[frame.site]!.loose };
  const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
  return rigid === null || rigid.body === -1
    ? null
    : { body: rigid.body, link: rigid.link, loose: null };
}

import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { pointSurface } from "../motion-measuring/pointSurface";
import type { AskedDirection } from "./AskedDirection";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import { refuseMeasured } from "./refuseMeasured";

/**
 * Find the surfaces of a relation that the asked directions read.
 *
 * The distance is that of one surface over the plane of the other one, so one of them has to
 * be flat. A slip is asked of two flat ones alone: where one is round, its point of touch
 * has a way on both surfaces, and that is no number of one pose.
 */
export function askSurfaces(
  staging: IAutoMovieResolvedStaging,
  { frames, from }: IAutoMovieResolvedStatement,
  statement: number,
  [x, y, z]: readonly AskedDirection[],
): IAutoMovieStagingResult<ISurfacesAsk> {
  const surface = (frame: IAutoMovieResolvedFrame): ISurfacePoints | null => {
    const fixed: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame);
    return fixed !== null && fixed.body >= 0 ? pointSurface(staging.bodies[fixed.body]!.rig, fixed) : null;
  };
  const slips: boolean = x !== null || z !== null;
  if (!slips && y === null) return { success: true, value: { from: -1, height: null } };
  const [a, b] = [surface(frames[0]!), surface(frames[1]!)];
  if (a === null || b === null || !(a.flat || b.flat))
    return refuseMeasured(
      statement, "unsupported", "Two sites with surfaces, one of which is flat",
      "The surfaces of a relation meet, and none of them is a plane over which the other one stands.",
      "Name a site with a flat surface on one side, or let the frames meet in place of the surfaces.",
    );
  if (slips && !(a.flat && b.flat))
    return refuseMeasured(
      statement, "unsupported", "Open directions x and z, or two flat surfaces",
      "A round surface rolls over the other one, and how far it slips is a sum over the time and no number of a pose.",
      "Leave x and z open, and tie the turn to the way by a path or a coupling.",
    );
  return { success: true, value: { from: slips ? from : -1, height: y === null ? null : a.flat ? { plane: "a", over: b } : { plane: "b", over: a } } };
}

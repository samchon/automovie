import type {
  IAutoMovieResolvedFrameLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { assembleMovement } from "../piece-joining/assembleMovement";
import type { ILooseTrack } from "../staged-motion/ILooseTrack";
import type { IPlayback } from "../staged-motion/IPlayback";
import { markChains } from "../staged-motion/markChains";
import { placeTracks } from "../staged-motion/placeTracks";
import { playMoment } from "../staged-motion/playMoment";
import { prepareStagedMotion } from "../staged-motion/prepareStagedMotion";
import { trackLoose } from "../staged-motion/trackLoose";
import type { ILooseFollowed } from "./ILooseFollowed";
import { boundLoose } from "./boundLoose";

/**
 * Follow frames on loose parts through a finished movement, where the motion of it would play them.
 *
 * Only the points around each site are read, and only the links that carry them are placed. A part
 * that nothing has run there keeps its rest shape on its body. At a second at which the points
 * around a site tell no attitude, and where its body does not exist, the frame has no entry.
 *
 * @param movement The movement with its runs.
 */
export function followLoose(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "masses" | "runs">,
  frames: readonly IAutoMovieResolvedFrameLoose[],
): IAutoMovieStagingResult<ILooseFollowed, ILooseFollowed | null> {
  if (frames.length === 0)
    return { success: true, value: { bends: [], knots: () => [], placeAt: () => [], bound: () => null } };
  const written: IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> = assembleMovement(
    timed,
    movement,
    {
      name: null,
      loose: movement.runs.map(({ run }) => run),
    },
  );
  if (!written.success && written.value === null)
    return { ...written, value: null };
  const motion: IAutoMovieStagedMotion = written.value!;
  const wants: ReturnType<typeof markChains> = markChains(motion, frames);
  const playback: IPlayback = prepareStagedMotion(
    motion,
    motion.bodies.map((_, body) => wants.has(body)),
    wants,
  );
  const tracks: readonly ILooseTrack[] = trackLoose(playback, frames);
  return {
    ...written,
    value: {
      bends: tracks.flatMap(({ blocks }) =>
        blocks.flatMap((
          { block: { interval: { start, end }, step, points, places } },
        ) => [
          end,
          ...Array.from({ length: places.length / (3 * points) }, (_, at) => Math.min(end, start + at * step)),
        ]),
      ),
      placeAt: (second, side) => placeTracks(tracks, playMoment(playback, second, side, true)),
      ...boundLoose(playback, tracks),
    },
  };
}

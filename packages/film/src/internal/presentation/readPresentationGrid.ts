import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import { readClock } from "../production-clock/readClock";
import type { IPresentationGrid } from "./IPresentationGrid";

const CLOCK: IAutoMovieFilmFrameClock = readClock();

/**
 * Read the grid of frames that an audit proved for the same bytes.
 *
 * The picture has to be decoded without a gap from zero to the end of the commissioned
 * number of frames, on a clock that divides a frame into whole ticks.
 */
export function readPresentationGrid(
  audit: AutoMovieFilmPresentation.IAudit | null,
  sha256: string,
): IPresentationGrid | null {
  if (
    audit === null ||
    audit.source.sha256 !== sha256 ||
    audit.expected.frameCount === 0
  )
    return null;
  const { video }: AutoMovieFilmPresentation.IAudit["streams"] = audit.streams;
  if (
    !video.success ||
    !video.continuous ||
    video.start.ticks !== 0 ||
    video.end.ticks <= 0 ||
    video.end.timeBase[0] !== video.start.timeBase[0] ||
    video.end.timeBase[1] !== video.start.timeBase[1]
  )
    return null;
  const { frameCount, frameRate }: AutoMovieFilmPresentation.IAudit["expected"] =
    audit.expected;
  const timeBase: IAutoMovieDeliveryContentAudit.Ratio = video.start.timeBase;
  const rate: IAutoMovieProductionFrameRate | null =
    CLOCK.rate(frameRate).value;
  const ticksPerFrame: number | null =
    rate && CLOCK.ticksPerFrame(timeBase, rate).value;
  return ticksPerFrame === null ||
    CLOCK.boundary(frameCount, ticksPerFrame).value !== video.end.ticks
    ? null
    : { frameCount, timeBase, ticksPerFrame };
}

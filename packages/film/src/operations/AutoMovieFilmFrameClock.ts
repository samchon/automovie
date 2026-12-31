import type { IAutoMovieFilmFrameClock } from "@automovie/interface";

import { readClock } from "../internal/production-clock/readClock";
import { resolveScreenLayerClock } from "../internal/reader/resolveScreenLayerClock";

/** Resolve rational frame boundaries independently of the current edit. */
export class AutoMovieFilmFrameClock implements IAutoMovieFilmFrameClock {
  private readonly operations: IAutoMovieFilmFrameClock = readClock();

  public readonly rate: IAutoMovieFilmFrameClock["rate"] = this.operations.rate;
  public readonly boundary: IAutoMovieFilmFrameClock["boundary"] = this.operations.boundary;
  public readonly frame: IAutoMovieFilmFrameClock["frame"] = this.operations.frame;
  public readonly seconds: IAutoMovieFilmFrameClock["seconds"] = this.operations.seconds;
  public readonly ticksPerFrame: IAutoMovieFilmFrameClock["ticksPerFrame"] = this.operations.ticksPerFrame;
  public readonly gridTick: IAutoMovieFilmFrameClock["gridTick"] = this.operations.gridTick;
  public readonly frameCount: IAutoMovieFilmFrameClock["frameCount"] = this.operations.frameCount;
  public readonly step: IAutoMovieFilmFrameClock["step"] = this.operations.step;
  /** Map a showing shot's screen second onto a referenced shot or footage source clock (#8801). */
  public readonly screenLayer: typeof resolveScreenLayerClock = resolveScreenLayerClock;
}

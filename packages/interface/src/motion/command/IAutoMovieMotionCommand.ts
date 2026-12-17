import type { IAutoMovieMotionAgendaCommand } from "./IAutoMovieMotionAgendaCommand";
import type { IAutoMovieMotionCall } from "./IAutoMovieMotionCall";
import type { IAutoMovieMotionCapture } from "./IAutoMovieMotionCapture";
import type { IAutoMovieMotionCheck } from "./IAutoMovieMotionCheck";
import type { IAutoMovieMotionChoice } from "./IAutoMovieMotionChoice";
import type { IAutoMovieMotionClockCommand } from "./IAutoMovieMotionClockCommand";
import type { IAutoMovieMotionCompose } from "./IAutoMovieMotionCompose";
import type { IAutoMovieMotionComposeFrame } from "./IAutoMovieMotionComposeFrame";
import type { IAutoMovieMotionCompute } from "./IAutoMovieMotionCompute";
import type { IAutoMovieMotionCurve } from "./IAutoMovieMotionCurve";
import type { IAutoMovieMotionEmit } from "./IAutoMovieMotionEmit";
import type { IAutoMovieMotionHold } from "./IAutoMovieMotionHold";
import type { IAutoMovieMotionOpaque } from "./IAutoMovieMotionOpaque";
import type { IAutoMovieMotionRead } from "./IAutoMovieMotionRead";
import type { IAutoMovieMotionReceive } from "./IAutoMovieMotionReceive";
import type { IAutoMovieMotionRepeat } from "./IAutoMovieMotionRepeat";
import type { IAutoMovieMotionSolve } from "./IAutoMovieMotionSolve";

/** An ordered operation in a reusable motion definition. */
export type IAutoMovieMotionCommand =
  | IAutoMovieMotionClockCommand
  | IAutoMovieMotionAgendaCommand
  | IAutoMovieMotionCall
  | IAutoMovieMotionCapture
  | IAutoMovieMotionComposeFrame
  | IAutoMovieMotionCheck
  | IAutoMovieMotionChoice
  | IAutoMovieMotionCompose
  | IAutoMovieMotionCompute
  | IAutoMovieMotionCurve
  | IAutoMovieMotionEmit
  | IAutoMovieMotionHold
  | IAutoMovieMotionOpaque
  | IAutoMovieMotionRead
  | IAutoMovieMotionReceive
  | IAutoMovieMotionRepeat
  | IAutoMovieMotionSolve;

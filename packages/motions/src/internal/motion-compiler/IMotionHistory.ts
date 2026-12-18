import type { IAutoMovieMotionCommand } from "@automovie/interface";

import type { IMotionFrameProjection } from "./IMotionFrameProjection";
import type { IAgendaGeneration } from "./agenda/IAgendaGeneration";
import type { IFlightHistory } from "./flight/IFlightHistory";
import type { IAckermannGeneration } from "./transport/IAckermannGeneration";
import type { ILeggedSupportGeneration } from "./transport/ILeggedSupportGeneration";
import type { ILeggedTimingGeneration } from "./transport/ILeggedTimingGeneration";

/** Reusable owned generations, keyed by the exact selected occurrence. */
export interface IMotionHistory {
  /** Most recently reached reader per declaration. */
  frames?: Map<IAutoMovieMotionCommand, IMotionFrameProjection>;
  /** A second distinct reader only for declarations reused within one bind. */
  alternateFrames?: Map<IAutoMovieMotionCommand, IMotionFrameProjection>;
  vehicles?: Map<string, IAckermannGeneration>;
  flight?: IFlightHistory;
  timing?: Map<string, ILeggedTimingGeneration>;
  support?: Map<string, ILeggedSupportGeneration>;
  agendas?: Map<string, IAgendaGeneration>;
}

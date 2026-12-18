import type {
  IAutoMovieMotionCall,
  IAutoMovieMotionCase,
  IAutoMovieMotionCommand,
} from "@automovie/interface";

/** Structural children, including alternatives that must bind but may never run. */
export function motionChildren(
  command: IAutoMovieMotionCommand,
): readonly IAutoMovieMotionCall[] {
  switch (command.type) {
    case "call":
      return [command];
    case "repeat":
      return [command.body];
    case "choice":
      return command.cases.map(
        (arm: IAutoMovieMotionCase): IAutoMovieMotionCall => arm.call,
      );
    case "receive":
    case "read":
    case "clock":
    case "capture":
    case "composeFrame":
    case "curve":
    case "hold":
    case "compute":
    case "check":
    case "emit":
    case "opaque":
    case "compose":
    case "agenda":
    case "solve":
      return [];
  }
  return [];
}

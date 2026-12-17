import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanJumpAirborne,
} from "@automovie/interface";

/** State a jump's somersaults and twists as signed turns. */
export function declareJumpTurns({
  somersault,
  twist,
  way,
}: IAutoMovieMotionHumanJumpAirborne.IRotation): IAutoMovieMotionHumanFlight.ITurns {
  const turns: number = somersault ?? 0;
  return {
    somersaults: way === "backward" || way === "right" ? -turns : turns,
    twists: twist,
    axis: way === "left" || way === "right" ? "sagittal" : "transverse",
  };
}

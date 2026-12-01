import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRoot,
} from "@automovie/interface";
import { placeHumanRoot } from "./placeHumanRoot";

/*
 * The body displaced by an offset that varies with time.
 * Parameter props: The window and the offset.
 * Returns: The primitive, on the root.
 */
export function travelHumanRoot(
  props: IAutoMovieMotionHumanRoot.ITravel,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["root"],
    reads: ["root"],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => placeHumanRoot(posture, props.offset(seconds)),
  };
}

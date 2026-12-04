import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";
import type { IHumanFrame } from "../../perform/internal/IHumanFrame";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";

/** The root and yaw from a displayed frame's root channel. */
export function prepareHumanPerformanceFrameRoot(
  frame: HumanPerformanceFrameReader,
): (t: number) => IAutoMovieMotionHumanActionContext.IRoot {
  const channels: readonly AutoMovieMotionHumanChannel[] = ["root"];
  return (t: number): IAutoMovieMotionHumanActionContext.IRoot => {
    const { posture }: IHumanFrame = frame(t, channels);
    return { position: posture.root, yaw: posture.yaw };
  };
}

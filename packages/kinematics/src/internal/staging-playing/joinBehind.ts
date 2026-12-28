import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IBegunLeg } from "./IBegunLeg";
import type { IFinished } from "./IFinished";
import { joinFinished } from "./joinFinished";

/** What a leg gives, behind what was finished before it. */
export function joinBehind(
  begun: IBegunLeg | null,
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  second: number,
  behind: IFinished,
): IFinished {
  if (begun === null || begun.front === null)
    return { ...behind, loose: behind.loose.filter((
    { runs },
  ) => runs.length > 0) };
  return joinFinished({
    front: begun.front,
    behind,
    timed,
    bodies: begun.opened.bodies,
    second,
  });
}

import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFramePerson } from "./IHumanFramePerson";
import { prepareReadHumanDisplay } from "./prepareReadHumanDisplay";

/** Read a displayed root position without building a canonical pose. */
export function prepareReadHumanPosition(
  person: IHumanFramePerson,
): (t: number) => IAutoMovieVector3 {
  const standing: IAutoMovieVector3 = person.initial.root;
  const channels: readonly AutoMovieMotionHumanChannel[] = ["root"];
  return prepareReadHumanDisplay(person, (time, segment): IAutoMovieVector3 =>
    segment === undefined
      ? standing
      : segment.composed.read(time, channels).posture.root,
  );
}

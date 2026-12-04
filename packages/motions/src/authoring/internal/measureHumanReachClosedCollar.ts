import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import type { HumanThreadInput } from "./HumanThreadInput";
import type { IHumanClosedCollarCourse as ICollarCourse } from "./IHumanClosedCollarCourse";
import type { IHumanThreadMeasure } from "./IHumanThreadMeasure";
import { prepareHumanClosedCollarCourse as course } from "./prepareHumanClosedCollarCourse";

/** Measure a level held collar's approach and straight head passage. */
export function measureHumanReachClosedCollar(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  const { entry, opening, clear }: ICollarCourse = course(
    context,
    props,
    "measure",
  );
  const first: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(entry.position, opening.position),
  );
  const last: number = first + humanTimingTransport(
    AutoMovieEngineVector3.distance(opening.position, clear.position),
  );
  return {
    opening: first,
    clear: last,
    end: last + humanTimingSeconds("brief"),
  };
}

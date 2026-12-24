import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { prepareStates } from "../orbit/prepareStates";
import { readOrbitAscent } from "../orbit/readOrbitAscent";
import type { IEntityClock } from "./IEntityClock";
import { prepareRotorLift } from "./prepareRotorLift";

/** Prepare the frame reader of a clock whose course runs through authored states or an ascent. */
export function bindStates(
  { source, ascent }: IEntityClock,
): ((
  time: number,
) => IAutoMovieMotionFrameSample) | null {
  if (ascent) return readOrbitAscent(ascent);
  if (source.type !== "entity" || source.course?.type !== "states") return null;
  const rotors = source.travels?.find((drive) => drive.type === "rotors");
  return (rotors ? prepareRotorLift(source.course, rotors) : prepareStates(source.course))?.at ??
    null;
}

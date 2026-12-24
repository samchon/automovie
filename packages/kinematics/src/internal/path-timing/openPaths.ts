import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { timesFinding } from "./timesFinding";

/** One finding for each form of a way or a pace that is not solved yet. */
export function openPaths({
  along,
  pace,
  marks,
}: AutoMovieKinematicsPathTiming.IProps): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const refuse = (value: string | number, what: string, fix: string): void => {
    errors.push(timesFinding("AutoMovieKinematicsPathTiming.time", {
      kind: "unsupported",
      value,
      expected: "A fastest pace without a limit of the change of acceleration, an eased one or an even one",
      reason: `${what} is not solved yet.`,
      fix,
    }));
  };
  if (pace.type === "damped" || pace.type === "keyed")
    refuse(pace.type, `A ${pace.type} pace`, "State a fastest, eased or even pace.");
  else if (marks.length > 0) refuse(marks.length, "A place that is passed at a stated second", "Divide the way there.");
  if (pace.type === "eased")
    for (const number of [pace.peak, pace.passes])
      if (number !== undefined && typeof number !== "number")
        refuse(number.type, "A number of a pace that depends on something else", "State it as a plain number.");
  if (pace.type === "fastest" && pace.jerk !== undefined)
    refuse(pace.jerk, "A fastest pace with a greatest change of acceleration", "Leave it out, or state an eased pace.");
  along.forEach(({ curve, jerk }: AutoMovieKinematicsPathTiming.ITrack, index: number): void => {
    if (curve.repeats !== undefined) refuse(index, `Curve ${index}, which comes again along the way,`, "Write its passes out.");
    if (jerk === null) return;
    if (pace.type === "fastest") refuse(jerk, `A fastest pace with a greatest change of acceleration, as curve ${index} has it,`, "State an eased or even pace.");
    else if (curve.kind !== "scalar") refuse(jerk, `A greatest change of acceleration along a length, as curve ${index} has it,`, "Leave it out.");
  });
  return errors;
}

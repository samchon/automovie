import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { timesFinding } from "../path-timing/timesFinding";
import { sayMoment } from "./sayMoment";

/**
 * One finding for each form of a bound that is not solved yet.
 *
 * Each of them would change seconds, so none is passed over.
 */
export function openForms({
  moments,
  durations,
  events,
  cuts,
}: AutoMovieKinematicsMomentTimes.IProps): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const refuse = (
    value: string | number,
    what: string,
    fix: string,
  ): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> =>
    timesFinding("AutoMovieKinematicsMomentTimes.solve", {
      kind: "unsupported",
      value,
      expected: "Bounds between moments, wishes as a number or a reach, and events that never come",
      reason: `${what} is not solved yet.`,
      fix,
    });
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  moments.forEach(({ between, shift }: IAutoMovieResolvedMoment, index: number): void => {
    if (between !== null)
      errors.push(refuse(between.share, `A share of the time between two moments, as ${sayMoment(moments, index)} has it,`, "State the seconds between the moments."));
    if (shift !== 0)
      errors.push(refuse(shift, `A manner that moves ${sayMoment(moments, index)} alone`, "Leave the time out of the manner."));
  });
  durations.forEach(({ prefers, from }: IAutoMovieResolvedDuration, index: number): void => {
    if (prefers !== null && typeof prefers !== "number" && !("distance" in prefers))
      errors.push(refuse(index, `A wanted duration that follows a curve, as after ${sayMoment(moments, from)},`, "State the wanted seconds as a number."));
  });
  for (const { moment, second } of events)
    if (second !== null)
      errors.push(refuse(second, `An event that comes, as ${sayMoment(moments, moment)} does,`, "State the second at which it is planned."));
  for (const { moment } of cuts)
    errors.push(refuse(moment, `A group that ${sayMoment(moments, moment)} calls off`, "Leave out the moment that calls the group off."));
  return errors;
}

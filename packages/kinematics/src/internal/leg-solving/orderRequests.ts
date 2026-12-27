import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { leadsOfRolling } from "../contact-resting/leadsOfRolling";
import { findingsOf } from "../finding-placing/findingsOf";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { groupLoose } from "../loose-running/groupLoose";
import { moverOfLoose } from "../loose-running/moverOfLoose";
import type { IMovement } from "./IMovement";
import type { IPassState } from "./IPassState";
import type { ITimed } from "./ITimed";

/**
 * Tell which loose things run together, and give each run its place in the order of the steps.
 *
 * Which things can meet follows from the ways that are stated, so it is asked as soon as these are laid
 * and before the first step.
 *
 * A part that follows by its lag also waits for the runs that move a body which leads it.
 */
export function orderRequests(
  timed: ITimed,
  movement: Pick<IMovement, "pieces">,
  { durations }: Pick<IPassState, "durations">,
): IAutoMovieStagingResult<ITimed> {
  const { passes, staging, schedule, reads, begin, open } = timed;
  const grouped: ReturnType<typeof groupLoose> = groupLoose(timed, movement);
  findingsOf(grouped).forEach((finding) => passes.tell(finding));
  const requests: readonly ILooseRequest[] = grouped.value;
  if (requests.length === 0) return { success: true, value: timed };
  /** The runs that move a body which leads a lag, by the numbers that the order gives to runs. */
  const runsBefore = ({ members, leaders }: ILooseRequest): readonly number[] =>
    members.some(({ part }) => moverOfLoose(timed, part) !== "lag")
      ? []
      : requests.flatMap((other, number) =>
          other.members.some(
            ({ part }) => leaders.includes(part.body) && moverOfLoose(timed, part) !== "lag",
          )
            ? [staging.bodies.length + number]
            : [],
        );
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches({
    staging, schedule, reads,
    requests: requests.map((request) => ({ ...request, leaders: Int32Array.of(...request.leaders, ...runsBefore(request)) })),
    // A contact whose second a round has found waits for nobody any more.
    open: open.filter(({ statement, open: { moment } }) => !durations.some((
      one,
    ) => one.statement === statement && one.bound.to === moment)).map((
      one,
    ) => one.open),
    ...(begin === 0 ? {} : { begin }),
  });
  if (!steps.success) return steps;
  const ordered: ITimed = { ...timed, steps: steps.value, requests };
  return {
    success: true,
    value: { ...ordered, rolling: leadsOfRolling(ordered) },
  };
}

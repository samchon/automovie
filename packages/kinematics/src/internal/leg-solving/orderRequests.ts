import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { leadsOfRolling } from "../contact-resting/leadsOfRolling";
import { findingsOf } from "../finding-placing/findingsOf";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { groupLoose } from "../loose-running/groupLoose";
import { simulatedFrom } from "../loose-running/simulatedFrom";
import type { IMovement } from "./IMovement";
import type { IPassState } from "./IPassState";
import type { ITimed } from "./ITimed";
import { withLagLeaders } from "./withLagLeaders";

/**
 * Tell which loose things run together, and give each run its place in the order of the steps.
 *
 * Which things can meet follows from the ways that are stated, so it is asked as soon as these are laid
 * and before the first step. The solves can bring a body elsewhere, so `findReached` asks once more behind the last
 * step, and what an earlier round has found counts here.
 *
 * A part that follows by its lag also waits for the runs that move a body which leads it. Each request keeps the
 * second from which it is simulated, so none of its runs works that out again.
 */
export function orderRequests(
  timed: ITimed,
  movement: Pick<IMovement, "pieces">,
  { durations, reached }: Pick<IPassState, "durations" | "reached">,
): IAutoMovieStagingResult<ITimed> {
  const { passes, staging, schedule, reads, begin, open } = timed;
  const lagging = new Set<ILooseRequest.IMember["part"]>();
  const grouped: ReturnType<typeof groupLoose> = groupLoose(timed, movement, lagging, reached);
  findingsOf(grouped).forEach((finding) => passes.tell(finding));
  const requests: readonly ILooseRequest[] = grouped.value;
  if (requests.length === 0) return { success: true, value: timed };
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches({
    staging, schedule, reads,
    requests: withLagLeaders(requests, staging.bodies.length, (part) => lagging.has(part)),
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
  const led: ITimed = { ...ordered, rolling: leadsOfRolling(ordered) };
  return {
    success: true,
    value: {
      ...led,
      // What rolls carries its body too, so only now it is known when matter comes free.
      requests: requests.map((request) => ({
        ...request,
        forced: simulatedFrom(led, request.members),
      })),
    },
  };
}

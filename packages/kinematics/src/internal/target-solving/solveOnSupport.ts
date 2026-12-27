import type { IAutoMovieResolvedOrder } from "@automovie/interface";

import { fitsMasses } from "../schedule-setting/fitsMasses";
import { solveMoment } from "./solveMoment";

/**
 * A support inequality with room to spare exerts no force on a limb.
 * When independent chains are the only writers, solve them without that
 * inequality and test the common centre on the complete resulting pose.
 * A boundary, a miss or a missing reading still needs the joint program.
 */
export function solveOnSupport(
  request: Parameters<typeof solveMoment>[0],
  separate: IAutoMovieResolvedOrder | null,
): ReturnType<typeof solveMoment> {
  const { masses, passes, staging, movesMass } = request;
  const [support] = masses;
  if (movesMass && masses.length === 1 && support &&
    support.edges.length > 0 && support.velocity === null &&
    support.centre.every((value) => value === null) &&
    request.order.parts.length > 1 && request.order.parts.every(({ unknowns }) =>
      unknowns.length === 1 && unknowns[0]!.body === support.bodies[0] &&
      !movesMass(staging.bodies[unknowns[0]!.body]!.rig, unknowns[0]!))) {
    // A fixed centre cannot cross an edge in this solve. Check it once
    // before asking the limbs. A boundary or miss belongs to one of them.
    const fits = fitsMasses({ passes, staging }, request.near, masses, true);
    if (fits.success && fits.value) {
      const solved = solveMoment({ ...request, masses: [] });
      if (!solved.success) return solved;
      return { ...solved, value: { ...solved.value, supported: masses } };
    }
    return solveMoment(request);
  }
  if (separate === null || separate.carried.length || request.solids !== null ||
    request.reach || request.rates || request.hung?.length || request.guess !== null ||
    masses.length !== 1 || !support || support.bodies.length !== 1 ||
    support.velocity !== null || !support.edges.length || support.centre.some((x) => x !== null) ||
    (request.history && !request.history.trial) ||
    separate.parts.some(({ unknowns, after, statements }) => after.length || unknowns.length !== 1 ||
      statements.some((number) => staging.statements[number]!.statement.type !== "relation") ||
      unknowns[0]!.root || unknowns[0]!.body !== support.bodies[0]))
    return solveMoment(request);

  // Keep trial findings out of the accepted solve. A proof or a miss
  // on an independent limb alone cannot decide the coupled question.
  let warned = false;
  const { repeats: _repeats, history, ...rest } = request;
  const run = () => solveMoment({
    ...rest, order: separate, masses: [],
    passes: { ...passes, tell: () => { warned = true; } },
  });
  const trial = history?.trial ? history.trial(run) : run();
  if (trial.success && !warned && trial.value.parts.every(({ answers, stopped }) =>
    stopped === "settled" && answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met"))) {
    const fits = fitsMasses({ passes, staging }, trial.value.pose, masses, true);
    if (fits.success && fits.value)
      return { ...trial, value: { ...trial.value, supported: masses } };
  }
  return solveMoment(request);
}

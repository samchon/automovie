import type { IAutoMovieMotionInterval } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import { overlapInTime } from "../schedule-setting/overlapInTime";

/**
 * Tell the second at which matter has nothing any more that carries its body, or `null` when this never happens.
 *
 * While something carries a body, the matter on it goes along. Behind that it would drop, fold or fly. Matter that
 * a link holds follows that link, so it never comes free, and neither does that of a fixed body.
 */
export function freedAt(
  timed: ITimed,
  { body, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): number | null {
  const { staging, holders, rolling, schedule: { phases } } = timed;
  const { rig, fixed } = staging.bodies[body]!;
  const matter = loose === null ? undefined : rig.rig.loose?.[loose];
  if (
    fixed || matter === undefined || matter.type === "joints" ||
    matter.fixed.some(({ points }) => points.length > 0)
  )
    return null;
  const led: readonly IAutoMovieMotionInterval[] = [
    ...rootSections(timed, true).filter(({ by }) => by === "base" || typeof by === "object"),
    ...rolling.led,
  ].flatMap((one) => (one.body === body ? [one.interval] : []));
  let carried: boolean = false;
  for (
    const { phase, relations } of
    holders.filter((held) => held.body === body)
  ) {
    const { interval } = phases[phase]!;
    const carries: boolean = relations.length > 0 ||
      led.some((one) => overlapInTime(one, interval));
    if (carried && !carries) return interval.start;
    carried ||= carries;
  }
  return null;
}

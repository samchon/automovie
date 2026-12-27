import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { rootSections } from "../root-carrying/rootSections";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { stagingFinding } from "./stagingFinding";

/**
 * Tell which matter keeps its shape although its body has come free of everything that carried it.
 *
 * While something carries a body, the matter on it goes along and its shape is that of its asset. Behind that it would
 * drop, fold or fly, which only a simulation shows. Matter that a link holds follows that link, so it is not among them.
 *
 * @param members Loose parts that nobody simulates.
 */
export function tellFreed(
  timed: ITimed,
  members: readonly ILooseRequest.IMember[],
): readonly IPasses.IFinding[] {
  const { staging } = timed;
  return members.flatMap((
    { part: { body, loose } },
  ): readonly IPasses.IFinding[] => {
    const { rig, fixed } = staging.bodies[body]!;
    const matter = loose === null ? undefined : rig.rig.loose?.[loose];
    if (
      fixed || matter === undefined || matter.type === "joints" || matter.fixed.some((
      { points },
    ) => points.length > 0)
    )
      return [];
    const second: number | null = freedAt(timed, body);
    return second === null
      ? []
      : [stagingFinding({
          kind: "uncalculated",
          severity: "warning",
          segments: ["bodies", body, "simulates"],
          value: matter.id,
          expected: "A simulation of matter that nothing carries",
          reason: `From ${second} s on nothing carries this body any more, and nothing holds "${matter.id}" either. It goes along in the shape of its asset, as if it were stiff.`,
          fix: `Name "${matter.id}" in \`simulates\` of the body where its softness is seen.`,
        })];
  });
}

/** Second at which the first time without a carrier begins behind one with a carrier, or `null` without such a time. */
function freedAt(timed: ITimed, body: number): number | null {
  const { holders, rolling, schedule: { phases } } = timed;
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

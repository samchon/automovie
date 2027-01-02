import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { goingApart } from "../staging-opening/goingApart";
import { jointRows } from "./jointRows";
import { releasesAt } from "./releasesAt";

/**
 * List the times in which joints of a body are released, for each body in order of time.
 *
 * While the same joints are released it is one time, whichever changes release them. A link that came off in
 * an earlier motion and was still on its way has its joint released for all of the time. Joints that the
 * body simulates anyway are not among them. All times of a body are one loose part
 * behind those of its rig, so its number is the same in every reading.
 */
export function releasedMembers({
  staging,
  schedule,
  jointIndex = jointRows.prepare(),
}: Pick<ITimed, "staging" | "schedule" | "jointIndex">): readonly ILooseRequest.IMember[] {
  const { phases, seconds } = schedule;
  return staging.bodies.flatMap(
    (
      { rig, simulates = [], from: begin, to: end },
      body,
    ): readonly ILooseRequest.IMember[] => {
      const { joints = [], loose = [] } = rig.rig;
      const own: ReadonlySet<string> = new Set(
        loose.flatMap((one, number) => (one.type === "joints" && simulates.includes(number) ? one.joints : [])),
      );
      const apart: ReadonlySet<string> = goingApart(staging, body);
      const times: {
        from: number;
        to: number;
        last: number;
        joints: readonly string[];
      }[] = [];
      for (const [phase, { interval, from, to }] of phases.entries()) {
        if (interval.start < seconds[begin]! || seconds[end]! < interval.end)
          continue;
        const releases: ReturnType<typeof releasesAt> = releasesAt(
          { staging, schedule, jointIndex },
          body,
          interval,
        );
        if (apart.size === 0 && releases.length === 0) continue;
        const free: readonly string[] = joints
          .map(({ id }) => id)
          .filter(
            (id) =>
              !own.has(id) &&
              (apart.has(id) || releases.some((one) => one.joints?.includes(id) ?? true)),
          );
        if (free.length === 0) continue;
        const before = times.at(-1);
        if (
          before !== undefined &&
          before.last === phase - 1 &&
          before.joints.join("\n") === free.join("\n")
        )
          [before.to, before.last] = [to, phase];
        else times.push({ from, to, last: phase, joints: free });
      }
      return times.map(({ from, to, joints: free }) => ({
        part: { body, link: null, loose: loose.length },
        from,
        to,
        joints: free,
      }));
    },
  );
}

import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { IHumanArmTrajectoryReading } from "../solver/IHumanArmTrajectoryReading";
import type { IHumanArmTrajectoryRetimePath } from "./IHumanArmTrajectoryRetimePath";
import type { IHumanArmTrajectoryTiming } from "./IHumanArmTrajectoryTiming";
import type { IHumanArmTrajectoryTransports } from "./IHumanArmTrajectoryTransports";
import { prepareBoundedHumanArmKnotRates } from "./prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "./prepareHumanArmContinuousDuration";
import { prepareHumanArmTrajectoryTiming } from "./prepareHumanArmTrajectoryTiming";
import { prepareRetimedHumanArmTrajectory } from "./prepareRetimedHumanArmTrajectory";

/**
 * Retime the transports that touch a failed station.
 *
 * A site pins the whole pose to its instant. Between consecutive pins
 * with no interior key, the measured probe travel already fixes the
 * required dilation. Only a free transport needs a TOPP-RA time map.
 */
export function prepareHumanArmTrajectoryTransports(
  c: IContext,
  exceeded?: ReadonlySet<number>,
): (path: IHumanArmTrajectoryReading) => IHumanArmTrajectoryTransports {
  const ends: number[] = [0];
  for (let k: number = 1; k < c.n; ++k)
    if (k === c.n - 1 || c.sites.some((sites) => sites[k] !== undefined))
      ends.push(k);
  return (
    { x, evaluation }: IHumanArmTrajectoryReading,
  ): IHumanArmTrajectoryTransports => {
    let out: number[][][] | undefined;
    let ratio: number = 0;
    for (let i: number = 1; i < ends.length; ++i) {
      const from: number = ends[i - 1]!;
      const to: number = ends[i]!;
      if (to === from + 1) {
        const needed: number = evaluation.paceRatios?.[from] ?? 1;
        if (!Number.isFinite(needed)) return { success: false };
        ratio = Math.max(ratio, needed);
        continue;
      }
      let k: number = from;
      while (k <= to && !evaluation.failing[k] && !(k < to &&
        exceeded?.has(k)))
        ++k;
      if (k > to) continue;

      const path: IHumanArmTrajectoryRetimePath = {
        ...c,
        n: to - from + 1,
        open: false,
        times: c.times.slice(from, to + 1),
        frames: c.frames.map((arm) => arm.slice(from, to + 1)),
      };
      const span: number = c.times[to]! - c.times[from]!;
      const own: number[][][] = x.map((arm) => arm.slice(from, to + 1));
      const bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates> =
        prepareBoundedHumanArmKnotRates(path);
      const timed: IHumanArmTrajectoryTiming = prepareHumanArmTrajectoryTiming(path, {
        from, placed: evaluation.placed, bounded,
      })(own);
      if (!timed.success) return { success: false };
      const slowed: number[][][] = prepareRetimedHumanArmTrajectory(path, span)(
        own,
        timed,
      );
      const least: number = Math.max(
        timed.timed.times.at(-1)!,
        prepareHumanArmContinuousDuration(path, bounded)(slowed),
      );
      ratio = Math.max(ratio, least / span);
      if (ratio <= 1) {
        out ??= x.map((arm) => [...arm]);
        for (const [a, arm] of out.entries())
          for (let j: number = from + 1; j < to; ++j)
            arm[j] = slowed[a]![j - from]!;
      }
    }
    return { success: true, ratio, x: out ?? x };
  };
}

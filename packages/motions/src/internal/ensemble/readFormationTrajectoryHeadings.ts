import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import type { IFormationTrajectorySpanHeadings } from "./IFormationTrajectorySpanHeadings";

export function readFormationTrajectoryHeadings(
  s: readonly IAutoMovieMotionHumanFormation.ISample[],
): IFormationTrajectorySpanHeadings {
  const own: (number | null)[] = Array.from(
    { length: Math.max(0, s.length - 1) },
    (_: unknown, k: number): number | null => {
      const p: IAutoMovieMotionHumanFormation.ISample = s[k]!;
      const q: IAutoMovieMotionHumanFormation.ISample = s[k + 1]!;
      return Math.hypot(q.x - p.x, q.z - p.z) < 1e-9
        ? null
        : (Math.atan2(q.x - p.x, q.z - p.z) * 180) / Math.PI;
    },
  );
  const before: (number | null)[] = [];
  for (let k: number = 0; k < own.length; ++k)
    before.push(own[k] ?? before[k - 1] ?? null);
  const after: (number | null)[] = new Array(own.length).fill(null);
  for (let k: number = own.length - 1; k >= 0; --k)
    after[k] = own[k] ?? after[k + 1] ?? null;
  return { before, after };
}

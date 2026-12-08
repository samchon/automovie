import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

export function refuseTabletopReach(
  name: "first" | "second",
  role: IAutoMovieMotionMeetingRole,
  reason: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: `elbows.${name}`,
    value: role.subject,
    reason,
    fix: "set the seat, support point and clasp where that arm can reach them together",
  });
}

import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

export function refuseTabletopCast(
  roles: readonly Pick<IAutoMovieMotionMeetingRole, "name" | "subject">[],
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: "roles",
    value: roles.map(({ subject }) => subject),
    reason: "a supported tabletop clasp needs both seated performers",
    fix: "name the first and second performers",
  });
}

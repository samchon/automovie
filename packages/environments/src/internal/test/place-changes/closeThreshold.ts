import type { IAutoMovieEnvironmentOpeningFill } from "@automovie/interface";

import { editMember } from "./editMember";

/** Shut a named opening: its leaves stand at rest, and a bare one is walled up. */
export function closeThreshold<T>(declaration: T, name: string): T {
  return editMember(declaration, name, (member) => {
    const fill = member.fill as IAutoMovieEnvironmentOpeningFill | undefined;
    if (!fill) throw new RangeError(`"${name}" is no opening.`);
    if (fill.type === "void") return null;
    const { values: _, ...shut } = fill;
    return { ...member, fill: shut };
  });
}

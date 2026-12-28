import type { IAutoMovieEnvironmentModelSource } from "@automovie/interface";

import { editMember } from "./editMember";

/** Stand another thing in the place of a named piece, opening, object or occurrence. */
export function replaceThing<T>(
  declaration: T,
  name: string,
  model: IAutoMovieEnvironmentModelSource,
): T {
  return editMember(declaration, name, (member) => {
    for (const owner of ["fill", "content"] as const) {
      const held: unknown = member[owner];
      if (typeof held === "object" && held !== null && "model" in held)
        return { ...member, [owner]: { ...held, model } };
    }
    if ("model" in member) return { ...member, model };
    if ("use" in member) return { ...member, use: model };
    throw new RangeError(`"${name}" holds no thing.`);
  });
}

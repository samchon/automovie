import type {
  IAutoMovieModelPart,
  IAutoMovieRigLoose,
} from "@automovie/interface";

import { looseId } from "./looseId";

/** The drawn parts that move with a link. One that moves by itself is not drawn with its link. */
export function attachedParts(
  parts: readonly IAutoMovieModelPart[],
  loose: readonly IAutoMovieRigLoose[],
): readonly IAutoMovieModelPart[] {
  const own: ReadonlySet<string> = new Set(
    loose.flatMap((part): readonly string[] =>
      part.type === "joints"
        ? []
        : [
            part.id,
            ...(part.parts ?? []),
            ...(part.carries ?? []).map((one) => one.part),
          ],
    ),
  );
  return parts.filter(({ id }) => !own.has(id) && !own.has(looseId(id)));
}

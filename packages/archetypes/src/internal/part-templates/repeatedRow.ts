import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { placedPort } from "./placedPort";

/**
 * One part in copies along a course, to be mounted by its port `base` where the course begins.
 *
 * @param use The name of the repeated use, unique in the row.
 * @param part What stands at each place, in the coordinates of its own copy.
 * @param course Where the copies stand and how they are numbered.
 * @param places Sites of the part that each copy publishes under its own number.
 * @param rig What holds between the copies.
 */
export function repeatedRow(
  use: string,
  part: IAutoMoviePart,
  course: NonNullable<IAutoMoviePartUse["course"]>,
  places: readonly string[],
  rig?: IAutoMoviePartAssembly["rig"],
): IAutoMoviePartAssembly {
  const contacts = Object.fromEntries(
    places.map((name) => [name, { use, name, each: "copy" as const }]),
  );
  return A.assemble({
    base: "anchor",
    uses: {
      anchor: A.use(A.frame({ base: placedPort({ accepts: "base" }) })),
      [use]: A.use(part, { course }),
    },
    joins: {},
    ports: { base: A.ref("anchor", "base"), ...contacts },
    sites: contacts,
    ...(rig === undefined ? {} : { rig }),
  });
}

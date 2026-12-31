import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../../../primitives/assembly/AutoMovieArchetypePart";

/**
 * Publish all that a part publishes under the same names, whichever of its choices hold.
 *
 * A name that only an option has is left out with that option.
 *
 * @param use The use of the part in the assembly that publishes them.
 */
export function forwarded(
  use: string,
  part: IAutoMoviePartAssembly,
): Required<Pick<IAutoMoviePartAssembly, "ports" | "sites" | "controls" | "bands" | "boundaries">> &
  Pick<IAutoMoviePartAssembly, "forwardGroups"> {
  const rows = [part, ...(part.variants ?? [])];
  const places = (field: "ports" | "sites" | "controls" | "bands"): NonNullable<IAutoMoviePartAssembly["sites"]> =>
    Object.fromEntries(
      rows.flatMap((row) => Object.entries(row[field] ?? {})).map(([name, ref]) => [
        name,
        "each" in ref && ref.each === "copy"
          ? { use, name, each: "copy" as const }
          : AutoMovieArchetypePart.ref(use, name),
      ]),
    );
  return {
    // Only the compiler knows which members and bend controls the child publishes.
    ...(part.groups?.length || part.forwardGroups?.length ? { forwardGroups: [use] } : {}),
    ports: places("ports"),
    sites: places("sites"),
    controls: places("controls"),
    bands: places("bands"),
    boundaries: Object.fromEntries(
      rows.flatMap((row) => Object.keys(row.boundaries ?? {})).map((name) => [name, AutoMovieArchetypePart.ref(use, name)]),
    ),
  };
}

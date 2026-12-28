import type { IAutoMoviePartAssembly, IAutoMoviePartRef } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";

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
): Required<Pick<IAutoMoviePartAssembly, "ports" | "sites" | "controls" | "bands" | "boundaries">> {
  const rows = [part, ...(part.variants ?? [])];
  const names = (field: "controls" | "bands" | "boundaries"): Readonly<Record<string, IAutoMoviePartRef>> =>
    Object.fromEntries(
      rows.flatMap((row) => Object.keys(row[field] ?? {})).map((name) => [name, A.ref(use, name)]),
    );
  const places = (field: "ports" | "sites"): NonNullable<IAutoMoviePartAssembly["sites"]> =>
    Object.fromEntries(
      rows.flatMap((row) => Object.entries(row[field] ?? {})).map(([name, ref]) => [
        name,
        "each" in ref && ref.each === "copy"
          ? { use, name, each: "copy" as const }
          : A.ref(use, name),
      ]),
    );
  return {
    ports: places("ports"),
    sites: places("sites"),
    controls: names("controls"),
    bands: names("bands"),
    boundaries: names("boundaries"),
  };
}

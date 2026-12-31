import type { IAutoMovieModelDraw, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { E } from "./E";

/** Wrap a parameterized boat assembly in `uses.drawn` carrying its draw and bindings. */
export function passDrawn(
  part: IAutoMoviePartAssembly,
  draw: IAutoMovieModelDraw,
  bindings: Readonly<Record<string, E>>,
): IAutoMoviePartAssembly {
  const rows = [part, ...(part.variants ?? [])];
  const mapEntries = (
    field: "ports" | "sites" | "controls" | "bands",
  ): Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> =>
    Object.fromEntries(
      rows.flatMap((row) => Object.entries(row[field] ?? {})).map(([name, ref]) => [
        name,
        "each" in ref && ref.each === "copy"
          ? { use: "drawn", name, each: "copy" as const }
          : AutoMovieArchetypePart.ref("drawn", name),
      ]),
    );
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(part, { draw, bindings }) },
    joins: {},
    ...(part.groups?.length || part.forwardGroups?.length ? { forwardGroups: ["drawn"] } : {}),
    ports: mapEntries("ports"),
    sites: mapEntries("sites"),
    controls: mapEntries("controls"),
    bands: mapEntries("bands"),
  });
}

import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFrame,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** The thing on a parent that holds its `base` in another frame, under the same public names. */
export function turnParent(
  part: IAutoMoviePartAssembly,
  frame: IAutoMoviePartFrame,
): IAutoMoviePartAssembly {
  const rows = [part, ...(part.variants ?? [])];
  const places = (field: "ports" | "sites" | "controls" | "bands"): NonNullable<IAutoMoviePartAssembly["sites"]> =>
    Object.fromEntries(
      rows.flatMap((row) => Object.entries(row[field] ?? {})).map(([name, ref]) => [
        name,
        "each" in ref && ref.each === "copy"
          ? { use: "thing", name, each: "copy" as const }
          : AutoMovieArchetypePart.ref("thing", name),
      ]),
    );
  const { base: _base, ...others } = places("ports");
  return AutoMovieArchetypePart.assemble({
    base: "parent",
    ...(part.groups?.length || part.forwardGroups?.length ? { forwardGroups: ["thing"] } : {}),
    uses: {
      parent: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
        mount: { frame, accepts: "support" },
      })),
      thing: AutoMovieArchetypePart.use(part),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("parent", "mount"), AutoMovieArchetypePart.ref("thing", "base")) },
    sites: places("sites"),
    controls: places("controls"),
    bands: places("bands"),
    boundaries: Object.fromEntries(
      rows.flatMap((row) => Object.keys(row.boundaries ?? {})).map((name) => [name, AutoMovieArchetypePart.ref("thing", name)]),
    ),
    ports: { ...others, base: AutoMovieArchetypePart.ref("parent", "base") },
  });
}

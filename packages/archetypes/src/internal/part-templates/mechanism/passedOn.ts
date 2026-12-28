import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";

/**
 * A thing that is one use of a part and publishes all that the part does under the same names.
 *
 * @param part The part, whose sizes may be named dimensions.
 * @param options What the use states over it, such as the draw of those dimensions.
 */
export function passedOn(
  part: IAutoMoviePartAssembly,
  options: Omit<IAutoMoviePartUse, "part">,
): IAutoMoviePartAssembly {
  const forward = (table: object | undefined): Readonly<Record<string, IAutoMoviePartRef>> =>
    Object.fromEntries(Object.keys(table ?? {}).map((name) => [name, A.ref("drawn", name)]));
  const places = (table: IAutoMoviePartAssembly["sites"]) =>
    Object.fromEntries(Object.entries(table ?? {}).map(([name, ref]) => [
      name, "each" in ref && ref.each === "copy"
        ? { use: "drawn", name, each: "copy" as const }
        : A.ref("drawn", name),
    ]));
  return A.assemble({
    base: "drawn",
    uses: { drawn: A.use(part, options) },
    joins: {},
    ports: places(part.ports),
    sites: places(part.sites),
    controls: forward(part.controls),
    bands: forward(part.bands),
    boundaries: forward(part.boundaries),
  });
}

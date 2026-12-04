import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodySources, IAutoMovieHumanNamedSource, IAutoMovieHumanSourceDefinition } from "@automovie/interface";

import { trunkSource } from "./trunkSource";

export function original(
  context: IAutoMovieHumanBodySources.IOriginal,
  name: string,
): IAutoMovieHumanSourceDefinition | null {
  if (
    name === "trunk" ||
    name.startsWith("breast.") ||
    name.startsWith("gluteal.")
  )
    return (
      trunkSource(context)
        .sources.filter(
          (source: IAutoMovieHumanNamedSource): boolean =>
            source.name === name,
        )
        .at(-1)?.result ?? null
    );
  const sources: ReturnType<
    IAutoMovieHumanBodySources.IOriginal["limbSources"]
  > = context.limbSources();
  for (const side of ["left", "right"] as const) {
    if (name === "arm." + side) return sources.arm(side).definition();
    if (name === "thumb." + side || name.startsWith("finger." + side + "."))
      return sources.arm(side).digit(name)?.definition ?? null;
    if (name === "leg." + side) return sources.leg(side).leg.current();
    if (name === "foot." + side) return sources.leg(side).definition();
    if (name.startsWith("toe." + side + "."))
      return (
        sources
          .leg(side)
          .toes()
          .find(
            (toe: IAutoMovieHumanBodyLane.IToe): boolean =>
              toe.toe.name === name,
          )?.definition ?? null
      );
  }
  return null;
}

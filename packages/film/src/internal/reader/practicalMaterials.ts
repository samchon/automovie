import type { AutoMovieCompilerSide, IAutoMovieCompilerEnvironment, IAutoMovieFilmView } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import { surfaceKey } from "./surfaceKey";

export function practicalMaterials(
  shot: Pick<IBinding["shot"], "practicalSurfaces">,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[], duration: number,
): IFilmResult<(second: number, side?: AutoMovieCompilerSide) => IAutoMovieFilmView.ISurface[]> {
  const tracks: NonNullable<typeof shot.practicalSurfaces> = shot.practicalSurfaces ?? [];
  // Undefined stands for the only material of a part, so no slot may join it.
  const targets: Map<string, Map<string, Set<number | undefined>>> = new Map();
  for (const [i, track] of tracks.entries()) {
    const selected: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter((item): boolean => item.placement === track.node);
    const parts: Map<string, Set<number | undefined>> = targets.get(track.node) ?? new Map();
    const slots: Set<number | undefined> = parts.get(track.part) ?? new Set();
    const taken: boolean = slots.has(track.slot) || slots.has(undefined) ||
      (track.slot === undefined && slots.size !== 0);
    if (selected.length !== 1 || taken ||
      selected[0]!.model.parts.filter((item): boolean => item.id === track.part).length !== 1)
      return refuse("film.material", "presentation", ["practicalSurfaces", i], track.part,
        "One material track on one slot of one placed part", "Unknown or ambiguous material target.",
        "Select a unique placement and part, and give tracks on one part different slots.");
    parts.set(track.part, slots.add(track.slot));
    targets.set(track.node, parts);
    let previous: number = -Infinity;
    if (track.keys[0]?.time !== 0)
      return refuse("film.material", "presentation", ["practicalSurfaces", i, "keys"], track.node,
        "An opening material", "The first key must be at zero.", "Add the opening key.");
    for (const [j, key] of track.keys.entries()) {
      if (key.time <= previous || key.time >= duration ||
        selected[0]!.model.materials.filter((item): boolean => item.id === key.material).length !== 1)
        return refuse("film.material", "presentation", ["practicalSurfaces", i, "keys", j], key.material,
          "Ordered shot-local keys naming available materials", "Invalid key time or material.",
          "Use strictly increasing keys before the shot end and materials of the selected model.");
      previous = key.time;
    }
  }
  return { success: true, value: (second: number, side?: AutoMovieCompilerSide): IAutoMovieFilmView.ISurface[] =>
    tracks.map((track): IAutoMovieFilmView.ISurface => {
      const index: number = surfaceKey(track.keys, second, side);
      return {
        node: track.node, part: track.part, material: track.keys[index]!.material,
        ...(track.slot === undefined ? {} : { slot: track.slot }),
      };
    }) };
}

import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmView,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { surfaceKey } from "./surfaceKey";
import { uniqueTargets } from "./uniqueTargets";

/**
 * Bind the materials that a shot changes over time.
 *
 * A track without one target is left out, and so is a key that cannot count. The
 * first key that counts holds from the opening of the shot.
 */
export function practicalMaterials(
  shot: Pick<IBinding["shot"], "practicalSurfaces">,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[], duration: number,
  activeKey?: (trackIndex: number, keyIndex: number) => boolean,
): IFilmResult<IReader, IReader> {
  type ITrack = NonNullable<typeof shot.practicalSurfaces>[number];
  const found: IFindings = { errors: [], warnings: [] };
  const tracks: ITrack[] = [];
  type IDraw = IAutoMovieCompilerEnvironment.IDraw;
  const drawing = uniqueTargets<IDraw>((item) => item.placement);
  const part = uniqueTargets<IDraw["model"]["parts"][number]>((item) => item.id);
  const material = uniqueTargets<IDraw["model"]["materials"][number]>((item) => item.id);
  // Undefined stands for the only material of a part, so no slot may join it.
  const targets: Map<string, Map<string, Set<number | undefined>>> = new Map();
  for (const [i, track] of (shot.practicalSurfaces ?? []).entries()) {
    const selected = drawing(draws, track.node);
    const parts: Map<string, Set<number | undefined>> = targets.get(track.node) ??
      new Map();
    const slots: Set<number | undefined> = parts.get(track.part) ?? new Set();
    const taken: boolean = slots.has(track.slot) || slots.has(undefined) ||
      (track.slot === undefined && slots.size !== 0);
    if (!selected || taken || !part(selected.model.parts, track.part)) {
      found.errors.push(
        filmFinding(
          "film.material",
          "presentation",
          ["practicalSurfaces", i],
          track.part,
          "One material track on one slot of one placed part",
          "Unknown or ambiguous material target. The track is left out.",
          "Select a unique placement and part, and give tracks on one part different slots.",
        ),
      );
      continue;
    }
    parts.set(track.part, slots.add(track.slot));
    targets.set(track.node, parts);
    let previous: number = -Infinity;
    const keys: ITrack["keys"][number][] = [];
    for (const [j, key] of track.keys.entries()) {
      if (activeKey !== undefined && !activeKey(i, j)) continue;
      if (key.time >= 0 && key.time > previous && key.time < duration &&
        material(selected.model.materials, key.material)) {
        previous = key.time;
        keys.push(key);
      } else found.errors.push(filmFinding("film.material", "presentation", ["practicalSurfaces", i, "keys", j], key.material,
        "Ordered shot-local keys naming available materials", "Invalid key time or material. The key is left out.",
        "Use strictly increasing keys before the shot end and materials of the selected model."));
    }
    if ((activeKey?.(i, 0) ?? true) && track.keys[0]?.time !== 0) found.errors.push(filmFinding("film.material", "presentation", ["practicalSurfaces", i, "keys"], track.node,
      "An opening material", "The first key must be at zero. The first key that counts holds from the opening.", "Add the opening key."));
    if (keys.length) tracks.push({ ...track, keys });
  }
  return conclude<IReader>(
    (second, side) =>
      tracks.map(
        (track): IAutoMovieFilmView.ISurface => ({
          node: track.node,
          part: track.part,
          material: track.keys[surfaceKey(track.keys, second, side)]!.material,
          ...(track.slot === undefined ? {} : { slot: track.slot }),
        }),
      ),
    found,
  );
}

type IReader = (
  second: number,
  side?: AutoMovieCompilerSide,
) => IAutoMovieFilmView.ISurface[];

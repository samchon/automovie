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
  activeKey?: (trackIndex: number, keyIndex: number) => boolean | "invalid",
  checkOpening = true,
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
    const model = selected && !taken && part(selected.model.parts, track.part)
      ? selected.model : undefined;
    if (!model) {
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
    } else {
      parts.set(track.part, slots.add(track.slot));
      targets.set(track.node, parts);
    }
    const keys: ITrack["keys"][number][] = [];
    const faults: number[] = [];
    let invalid: Set<number> | undefined;
    if (!activeKey) {
      let previous = -Infinity;
      for (const [j, { time }] of track.keys.entries()) {
        if (time >= 0 && time > previous && time < duration) previous = time;
        else (invalid ??= new Set()).add(j);
      }
    }
    // Walk backwards so a rejected held key demands its predecessor, even
    // across a trim or a layout change. Never promote a future key over it.
    let predecessor = false;
    for (let j = track.keys.length - 1; j >= 0; --j) {
      const key = track.keys[j]!;
      const active = activeKey ? activeKey(i, j) : invalid?.has(j) ? "invalid" : true;
      if (active === "invalid") {
        if (checkOpening) faults.push(j);
        continue;
      }
      if (!model || !(active || predecessor)) continue;
      if (material(model.materials, key.material)) {
        keys.push(key);
        predecessor = false;
      } else {
        faults.push(j);
        predecessor = true;
      }
    }
    for (const j of faults.reverse())
      found.errors.push(filmFinding("film.material", "presentation", ["practicalSurfaces", i, "keys", j], track.keys[j]!.material,
        "Ordered shot-local keys naming available materials", "Invalid key time or material. The key is left out.",
        "Use strictly increasing keys before the shot end and materials of the selected model."));
    if (checkOpening && track.keys[0]?.time !== 0) found.errors.push(filmFinding("film.material", "presentation", ["practicalSurfaces", i, "keys"], track.node,
      "An opening material", "The first key must be at zero. The first key that counts holds from the opening.", "Add the opening key."));
    if (keys.length) tracks.push({ ...track, keys: keys.reverse() });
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

import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmView,
  IAutoMovieModel,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { surfaceKey } from "./surfaceKey";

/**
 * Bind the pictures that a shot puts on surfaces over time.
 *
 * A track without one surface is left out, and so is a key that cannot be drawn.
 * The first key that counts holds from the opening of the shot. `key` stays the
 * position among the declared keys.
 */
export function surfaceGraphics(
  shot: Pick<IBinding["shot"], "fonts" | "surfaceGraphics">,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  duration: number,
): IFilmResult<IReader, IReader> {
  type ITrack = NonNullable<typeof shot.surfaceGraphics>[number];
  type IKey = Pick<ITrack["keys"][number], "time" | "graphic"> & { readonly key: number };
  const found: IFindings = { errors: [], warnings: [] };
  const fonts: Set<string> = new Set();
  for (const [i, font] of (shot.fonts ?? []).entries()) {
    if (!font.id.trim() || fonts.has(font.id))
      found.errors.push(filmFinding("film.graphics", "presentation", ["fonts", i], font.id, "A unique font id",
        "The font cannot be selected by id. The first font of this id is taken.", "Name each font once."));
    fonts.add(font.id);
  }
  /** Why a track has no surface of its own. */
  function misplaced(
    { node, surface }: ITrack,
    used: ReadonlySet<string>,
  ): string | null {
    const matches: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter(
      (item): boolean => item.placement === node,
    );
    if (matches.length !== 1 || used.has(surface))
      return "Unknown placement or duplicate target.";
    const model: IAutoMovieModel = matches[0]!.model;
    const faces: IAutoMovieModelPlace[] = (model.affordances ?? []).filter(
      (item): boolean => item.id === surface,
    );
    const face: IAutoMovieModelPlace | undefined = faces[0];
    if (faces.length !== 1 || !face ||
      face.width === undefined || face.depth === undefined || face.width <= 0 || face.depth <= 0)
      return "The selected affordance has no unique positive surface.";
    if (face.rides === undefined) return null;
    const drivers: IAutoMovieModelPlace[] = model.affordances!.filter(
      (item): boolean => item.id === face.rides,
    );
    const parts: string[] = drivers[0]?.parts ?? [];
    const carrier: string | undefined = face.materialPart ??
      (parts.length === 1 ? parts[0] : undefined);
    return drivers.length !== 1 || !carrier || !parts.includes(carrier) ||
      model.parts.filter((item): boolean => item.id === carrier).length !== 1 ?
      "The articulated surface has no unique carrier part." : null;
  }
  /** Why a key cannot be drawn. */
  function unfit(
    { time, graphic: { emission, layers } }: ITrack["keys"][number],
    previous: number,
  ): string | null {
    if (!(time >= 0 &&
      time > previous &&
      time < duration))
      return "Invalid shot-local key time.";
    if (emission.kind === "emissive" && emission.luminance < 0)
      return "Invalid emissive luminance.";
    for (const layer of layers) {
      if (layer.x < 0 || layer.y < 0 || layer.width <= 0 || layer.height <= 0 ||
        layer.x + layer.width > 1 || layer.y + layer.height > 1) return "Layer outside the face.";
      if (layer.kind === "text" && (!layer.text || layer.size <= 0 ||
        (layer.font !== undefined && !fonts.has(layer.font)) ||
        layer.fallbacks?.some((id: string): boolean => !fonts.has(id)) ||
        (layer.lineHeight !== undefined &&
          layer.lineHeight <= 0))) return "Invalid text size, contents or font.";
      if (layer.kind === "image" && !layer.asset.trim())
        return "Missing image asset.";
      if (
        layer.kind === "feed" &&
        (!layer.camera.trim() ||
        !Number.isSafeInteger(layer.pixels) ||
        layer.pixels <= 0)
      )
        return "Invalid camera feed.";
    }
    return null;
  }
  const targets: Map<string, Set<string>> = new Map();
  const tracks: { readonly node: string; readonly surface: string; readonly keys: readonly IKey[] }[] = [];
  for (const [i, track] of (shot.surfaceGraphics ?? []).entries()) {
    const { node, surface } = track;
    function fault(reason: string, key?: number): void {
      found.errors.push(
        filmFinding(
          "film.graphics",
          "presentation",
          ["surfaceGraphics", i, ...(key === undefined ? [] : ["keys", key])],
          surface,
          "A single sized surface with ordered and resolvable graphics",
          reason,
          "Check the placement, surface, shot-local key times and layer resources.",
        ),
      );
    }
    const used: Set<string> = targets.get(node) ?? new Set();
    const lack: string | null = misplaced(track, used);
    if (lack !== null) {
      fault(`${lack} The track is left out.`);
      continue;
    }
    targets.set(node, used.add(surface));
    if (track.keys[0]?.time !== 0)
      fault("The track must open at zero. The first key that counts holds from the opening.");
    const keys: IKey[] = [];
    for (const [key, { time, graphic }] of track.keys.entries()) {
      const reason: string | null = unfit(
        { time, graphic },
        keys.at(-1)?.time ?? -Infinity,
      );
      if (reason === null) keys.push({ time, graphic, key });
      else fault(`${reason} The key is left out.`, key);
    }
    if (keys.length) tracks.push({ node, surface, keys });
  }
  return conclude<IReader>(
    (second, side) =>
      tracks.map(({ node, surface, keys }): IAutoMovieFilmView.IGraphic => {
        const { key, graphic }: IKey = keys[surfaceKey(keys, second, side)]!;
        return { node, surface, key, graphic };
      }),
    found,
  );
}

type IReader = (
  second: number,
  side?: AutoMovieCompilerSide,
) => IAutoMovieFilmView.IGraphic[];

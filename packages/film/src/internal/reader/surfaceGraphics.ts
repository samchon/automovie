import type {
  AutoMovieCompilerSide, IAutoMovieAffordance, IAutoMovieCompilerEnvironment, IAutoMovieFilmView, IAutoMovieModel,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import { surfaceKey } from "./surfaceKey";

export function surfaceGraphics(
  shot: Pick<IBinding["shot"], "fonts" | "surfaceGraphics">,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  duration: number,
): IFilmResult<(second: number, side?: AutoMovieCompilerSide) => IAutoMovieFilmView.IGraphic[]> {
  const fonts: Set<string> = new Set();
  for (const [i, font] of (shot.fonts ?? []).entries()) {
    if (!font.id.trim() || fonts.has(font.id))
      return refuse("film.graphics", "presentation", ["fonts", i], font.id, "A unique font id",
        "The font cannot be selected by id.", "Name each font once.");
    fonts.add(font.id);
  }
  const targets: Map<string, Set<string>> = new Map();
  const tracks: NonNullable<typeof shot.surfaceGraphics> = shot.surfaceGraphics ?? [];
  for (const [i, track] of tracks.entries()) {
    const { node, surface, keys } = track;
    function fault(reason: string, key?: number): ReturnType<typeof refuse> {
      return refuse("film.graphics", "presentation", ["surfaceGraphics", i, ...(key === undefined ? [] : ["keys", key])],
        surface, "A single sized surface with ordered and resolvable graphics", reason,
        "Check the placement, surface, shot-local key times and layer resources.");
    }
    const matches: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter((item): boolean => item.placement === node);
    const used: Set<string> = targets.get(node) ?? new Set();
    if (matches.length !== 1 || used.has(surface)) return fault("Unknown placement or duplicate target.");
    used.add(surface);
    targets.set(node, used);
    const model: IAutoMovieModel = matches[0]!.model;
    const faces: IAutoMovieAffordance[] = (model.affordances ?? []).filter((item): boolean => item.id === surface);
    const face: IAutoMovieAffordance | undefined = faces[0];
    if (faces.length !== 1 || face?.kind !== "surface" ||
      ![face.width, face.depth].every((n): boolean => n !== undefined && Number.isFinite(n) && n > 0))
      return fault("The selected affordance has no unique positive surface.");
    if (face.rides !== undefined) {
      const drivers: IAutoMovieAffordance[] = model.affordances!.filter((item): boolean => item.id === face.rides);
      const parts: string[] = drivers[0]?.parts ?? [];
      const carrier: string | undefined = face.materialPart ?? (parts.length === 1 ? parts[0] : undefined);
      if (drivers.length !== 1 || !carrier || !parts.includes(carrier) ||
        model.parts.filter((item): boolean => item.id === carrier).length !== 1)
        return fault("The articulated surface has no unique carrier part.");
    }
    if (keys[0]?.time !== 0) return fault("The track must open at zero.");
    let previous: number = -Infinity;
    for (const [j, key] of keys.entries()) {
      if (!(key.time > previous && key.time < duration)) return fault("Invalid shot-local key time.", j);
      previous = key.time;
      const { emission, layers } = key.graphic;
      if (emission.kind === "emissive" && !(emission.luminance >= 0 && Number.isFinite(emission.luminance)))
        return fault("Invalid emissive luminance.", j);
      for (const layer of layers) {
        if (!(layer.x >= 0 && layer.y >= 0 && layer.width > 0 && layer.height > 0 &&
          layer.x + layer.width <= 1 && layer.y + layer.height <= 1)) return fault("Layer outside the face.", j);
        if (layer.kind === "text" && (!layer.text || !(layer.size > 0 && Number.isFinite(layer.size)) ||
          (layer.font !== undefined && !fonts.has(layer.font)) ||
          (layer.lineHeight !== undefined && !(layer.lineHeight > 0 && Number.isFinite(layer.lineHeight)))))
          return fault("Invalid text size, contents or font.", j);
        if (layer.kind === "image" && !layer.asset.trim()) return fault("Missing image asset.", j);
        if (layer.kind === "feed" && (!layer.camera.trim() || !Number.isSafeInteger(layer.pixels) || layer.pixels <= 0))
          return fault("Invalid camera feed.", j);
      }
    }
  }
  return { success: true, value: (second: number, side?: AutoMovieCompilerSide): IAutoMovieFilmView.IGraphic[] =>
    tracks.map(({ node, surface, keys }): IAutoMovieFilmView.IGraphic => {
      const key: number = surfaceKey(keys, second, side);
      return { node, surface, key, graphic: keys[key]!.graphic };
    }) };
}

import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmView,
  IAutoMovieModel,
  IAutoMovieModelPlace,
  IAutoMovieSurfaceGraphicLayer,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerShot,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { findShotScreenCycle } from "./findShotScreenCycle";
import { resolveScreenLayerClock } from "./resolveScreenLayerClock";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import { shareFontFindings } from "./shareFontFindings";
import { surfaceKey } from "./surfaceKey";
import { uniqueTargets } from "./uniqueTargets";

interface IPreparedDynamicLayer {
  readonly index: number;
  readonly layer:
    | Extract<IAutoMovieSurfaceGraphicLayer, { readonly kind: "feed" }>
    | IAutoMovieSurfaceGraphicLayerShot
    | IAutoMovieSurfaceGraphicLayerFootage;
  readonly refused: boolean;
  readonly targetDuration?: number;
}

/**
 * Bind the pictures that a shot puts on surfaces over time.
 *
 * A track without one surface is left out, and so is a key that cannot be drawn.
 * The first key that counts holds from the opening of the shot. `key` stays the
 * position among the declared keys. Dynamic screen layers (`feed`, `shot`,
 * `footage`) validate shot cycles once during preparation and resolve their
 * source clocks and footage frames at read time (#8801). A font that is refused
 * stays in the view.
 *
 * @param admitFonts Checks the fonts against the asset ledger of the film. Omitted,
 *   no ledger is known.
 */
export function surfaceGraphics(
  shot: Pick<IBinding["shot"], "fonts" | "surfaceGraphics">,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  duration: number,
  screenContext?: surfaceGraphics.IScreenContext,
  admitFonts: ReturnType<typeof shareFontFindings> = shareFontFindings(),
): IFilmResult<IReader, IReader> {
  type ITrack = NonNullable<typeof shot.surfaceGraphics>[number];
  type IKey = Pick<ITrack["keys"][number], "time" | "graphic"> & {
    readonly key: number;
    readonly dynamicLayers: readonly IPreparedDynamicLayer[];
  };
  const admitted: IFindings = admitFonts(shot.fonts ?? []);
  const found: IFindings = {
    errors: [...admitted.errors],
    warnings: [...admitted.warnings],
  };
  const fonts: ReadonlySet<string> = new Set(shot.fonts?.map(({ id }): string => id));
  const drawing = uniqueTargets<IAutoMovieCompilerEnvironment.IDraw>((item) => item.placement);
  const affordance = uniqueTargets<IAutoMovieModelPlace>((item) => item.id);
  const part = uniqueTargets<IAutoMovieModel["parts"][number]>((item) => item.id);
  /** Why a track has no surface of its own. */
  function misplaced(
    { node, surface }: ITrack,
    used: ReadonlySet<string>,
  ): string | null {
    const selected = drawing(draws, node);
    if (!selected || used.has(surface))
      return "Unknown placement or duplicate target.";
    const model: IAutoMovieModel = selected.model;
    const face = model.affordances && affordance(model.affordances, surface);
    if (!face || face.width === undefined || face.depth === undefined ||
      !(face.width > 0 && face.width < Infinity && face.depth > 0 && face.depth < Infinity))
      return "The selected affordance has no unique positive surface.";
    if (face.rides === undefined) return null;
    const driver = affordance(model.affordances!, face.rides);
    const parts: string[] = driver?.parts ?? [];
    const carrier: string | undefined = face.materialPart ??
      (parts.length === 1 ? parts[0] : undefined);
    return !driver || !carrier || !parts.includes(carrier) || !part(model.parts, carrier) ?
      "The articulated surface has no unique carrier part." : null;
  }
  function invalidPlaybackTiming(
    layer: Pick<IAutoMovieSurfaceGraphicLayerShot, "trimStart" | "trimEnd" | "rate" | "afterEnd">,
  ): boolean {
    const start: number = layer.trimStart ?? 0;
    if (!(start >= 0 && start < Infinity)) return true;
    if (layer.trimEnd !== undefined && !(layer.trimEnd > start && layer.trimEnd < Infinity)) return true;
    if (layer.rate !== undefined && !(layer.rate > 0 && layer.rate < Infinity)) return true;
    return (
      layer.afterEnd !== "hold" &&
      layer.afterEnd !== "loop" &&
      layer.afterEnd !== "dark"
    );
  }
  /** Why a key cannot be drawn. */
  function unfit(
    { time, graphic: { emission, layers } }: ITrack["keys"][number],
    previous: number,
  ): string | null {
    if (!(time >= 0 && time > previous && time < duration))
      return "Invalid shot-local key time.";
    if (emission.kind === "emissive" && !(emission.luminance >= 0 && emission.luminance < Infinity))
      return "Invalid emissive luminance.";
    for (const layer of layers) {
      if (!(layer.x >= 0 && layer.y >= 0 && layer.width > 0 && layer.height > 0 &&
        layer.x + layer.width <= 1 && layer.y + layer.height <= 1)) return "Layer outside the face.";
      if (layer.kind === "text" && (!layer.text || !(layer.size > 0 && layer.size < Infinity) ||
        (layer.font !== undefined && !fonts.has(layer.font)) ||
        layer.fallbacks?.some((id: string): boolean => !fonts.has(id)) ||
        (layer.lineHeight !== undefined &&
          !(layer.lineHeight > 0 && layer.lineHeight < Infinity)))) return "Invalid text size, contents or font.";
      if (layer.kind === "image" && !layer.asset.trim())
        return "Missing image asset.";
      if (
        layer.kind === "feed" &&
        (!layer.camera.trim() ||
        !Number.isSafeInteger(layer.pixels) ||
        layer.pixels <= 0)
      )
        return "Invalid camera feed.";
      if (
        layer.kind === "shot" &&
        (!layer.shot.trim() ||
          !Number.isSafeInteger(layer.pixels) ||
          layer.pixels <= 0 ||
          invalidPlaybackTiming(layer))
      )
        return "Invalid shot screen layer.";
      if (
        layer.kind === "footage" &&
        (!(layer.fps > 0 && layer.fps < Infinity) ||
          invalidPlaybackTiming(layer) ||
          (layer.source.type === "sequence"
            ? layer.source.frames.length === 0 ||
              layer.source.frames.some((frame: string): boolean => !frame.trim())
            : !layer.source.asset.trim()))
      )
        return "Invalid footage screen layer.";
    }
    return null;
  }
  const targets: Map<string, Set<string>> = new Map();
  const tracks: { readonly trackIndex: number; readonly node: string; readonly surface: string; readonly keys: readonly IKey[] }[] = [];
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
      if (reason !== null) {
        fault(`${reason} The key is left out.`, key);
        continue;
      }
      const dynamicLayers: IPreparedDynamicLayer[] = [];
      for (let layerIndex: number = 0; layerIndex < graphic.layers.length; ++layerIndex) {
        const layer: IAutoMovieSurfaceGraphicLayer = graphic.layers[layerIndex]!;
        if (layer.kind === "feed") {
          dynamicLayers.push({ index: layerIndex, layer, refused: false });
          continue;
        }
        if (layer.kind === "footage") {
          dynamicLayers.push({ index: layerIndex, layer, refused: false });
          continue;
        }
        if (layer.kind !== "shot") continue;
        let refused: boolean = false;
        let targetDuration: number | undefined;
        if (screenContext !== undefined) {
          const cycle: readonly string[] | null = findShotScreenCycle(
            screenContext.shots,
            screenContext.shotId,
            layer.shot,
          );
          if (cycle !== null) {
            refused = true;
            found.errors.push(
              filmFinding(
                "film.graphics",
                "presentation",
                ["surfaceGraphics", i, "keys", key, "graphic", "layers", layerIndex, "shot"],
                layer.shot,
                "An acyclic shot screen reference",
                `Shot screen forms a self-reference cycle: ${cycle.join(" -> ")}.`,
                "Remove the cyclic shot reference so no shot shows itself directly or indirectly.",
              ),
            );
          } else {
            const targetShot: resolveShotScreenLayers.IShotDeclaration | undefined =
              screenContext.shots.get(layer.shot);
            if (targetShot === undefined) {
              refused = true;
              found.errors.push(
                filmFinding(
                  "film.graphics",
                  "presentation",
                  ["surfaceGraphics", i, "keys", key, "graphic", "layers", layerIndex, "shot"],
                  layer.shot,
                  "A declared shot in scope",
                  `Screen references unknown shot "${layer.shot}".`,
                  "Reference a declared shot id available in this scope.",
                ),
              );
            } else {
              targetDuration = targetShot.duration;
            }
          }
        }
        dynamicLayers.push({
          index: layerIndex,
          layer,
          refused,
          ...(targetDuration === undefined ? {} : { targetDuration }),
        });
      }
      keys.push({ time, graphic, key, dynamicLayers });
    }
    if (keys.length) tracks.push({ trackIndex: i, node, surface, keys });
  }
  const depth: number = screenContext?.depth ?? 0;
  const footageFrames: ReadonlyMap<string, number> | undefined =
    screenContext?.footageFrames;
  return conclude<IReader>(
    (second, side, onError) =>
      tracks.map(({ trackIndex, node, surface, keys }): IAutoMovieFilmView.IGraphic => {
        const active: IKey = keys[surfaceKey(keys, second, side)]!;
        const { key, graphic, dynamicLayers } = active;
        if (dynamicLayers.length === 0) {
          return { node, surface, key, graphic };
        }
        const screenSecond: number = second - active.time;
        const screenLayers: IAutoMovieFilmView.IScreenLayer[] = [];
        for (const entry of dynamicLayers) {
          if (depth >= 1) {
            screenLayers.push({
              index: entry.index,
              kind: entry.layer.kind,
              renderBackgroundOnly: true,
              dark: false,
              ...(entry.layer.kind === "shot" ? { shot: entry.layer.shot } : {}),
              sourceSecond: null,
              frameIndex: null,
            });
            continue;
          }
          if (entry.layer.kind === "feed") {
            screenLayers.push({
              index: entry.index,
              kind: "feed",
              renderBackgroundOnly: false,
              dark: false,
              sourceSecond: screenSecond,
              frameIndex: null,
            });
            continue;
          }
          if (entry.layer.kind === "shot") {
            if (entry.refused) {
              screenLayers.push({
                index: entry.index,
                kind: "shot",
                renderBackgroundOnly: false,
                dark: true,
                shot: entry.layer.shot,
                sourceSecond: null,
                frameIndex: null,
              });
              continue;
            }
            const effectiveEnd: number | undefined =
              entry.layer.trimEnd !== undefined && entry.targetDuration !== undefined
                ? Math.min(entry.layer.trimEnd, entry.targetDuration)
                : (entry.layer.trimEnd ?? entry.targetDuration);
            const clocked = resolveScreenLayerClock({
              screenSecond,
              ...(entry.layer.trimStart === undefined ? {} : { trimStart: entry.layer.trimStart }),
              ...(effectiveEnd === undefined ? {} : { trimEnd: effectiveEnd }),
              ...(entry.targetDuration === undefined ? {} : { sourceDuration: entry.targetDuration }),
              ...(entry.layer.rate === undefined ? {} : { rate: entry.layer.rate }),
              afterEnd: entry.layer.afterEnd,
            });
            screenLayers.push({
              index: entry.index,
              kind: "shot",
              renderBackgroundOnly: false,
              dark: clocked.dark,
              shot: entry.layer.shot,
              sourceSecond: clocked.sourceSecond,
              frameIndex: null,
            });
            continue;
          }
          const layer: IAutoMovieSurfaceGraphicLayerFootage = entry.layer;
          const availableFrames: number | undefined =
            layer.source.type === "sequence"
              ? layer.source.frames.length
              : footageFrames?.get(layer.source.asset);
          const sourceDuration: number | undefined =
            availableFrames !== undefined ? availableFrames / layer.fps : undefined;
          const clocked = resolveScreenLayerClock({
            screenSecond,
            ...(layer.trimStart === undefined ? {} : { trimStart: layer.trimStart }),
            ...(layer.trimEnd === undefined ? {} : { trimEnd: layer.trimEnd }),
            ...(sourceDuration === undefined ? {} : { sourceDuration }),
            ...(layer.rate === undefined ? {} : { rate: layer.rate }),
            afterEnd: layer.afterEnd,
          });
          if (clocked.dark || clocked.sourceSecond === null) {
            screenLayers.push({
              index: entry.index,
              kind: "footage",
              renderBackgroundOnly: false,
              dark: true,
              sourceSecond: null,
              frameIndex: null,
            });
            continue;
          }
          let frameIndex: number = Math.floor(clocked.sourceSecond * layer.fps);
          if (
            availableFrames !== undefined &&
            availableFrames > 0 &&
            layer.afterEnd === "hold" &&
            frameIndex >= availableFrames
          ) {
            frameIndex = availableFrames - 1;
          }
          if (
            availableFrames !== undefined &&
            (frameIndex < 0 || frameIndex >= availableFrames)
          ) {
            onError?.(
              filmFinding(
                "film.graphics",
                "presentation",
                ["surfaceGraphics", trackIndex, "keys", key, "graphic", "layers", entry.index],
                clocked.sourceSecond,
                `A footage frame in [0, ${availableFrames})`,
                `Footage has no frame at source second ${clocked.sourceSecond} (frame ${frameIndex}, available ${availableFrames}).`,
                "Trim the footage layer within its available frames or choose hold/dark end behaviour.",
              ),
            );
            screenLayers.push({
              index: entry.index,
              kind: "footage",
              renderBackgroundOnly: false,
              dark: true,
              sourceSecond: clocked.sourceSecond,
              frameIndex: null,
            });
            continue;
          }
          screenLayers.push({
            index: entry.index,
            kind: "footage",
            renderBackgroundOnly: false,
            dark: false,
            sourceSecond: clocked.sourceSecond,
            frameIndex,
          });
        }
        return { node, surface, key, graphic, screenLayers };
      }),
    found,
  );
}

type IReader = (
  second: number,
  side?: AutoMovieCompilerSide,
  onError?: (finding: IFilmFinding) => void,
) => IAutoMovieFilmView.IGraphic[];

export namespace surfaceGraphics {
  export interface IScreenContext {
    readonly shotId: string;
    readonly shots: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>;
    readonly depth?: number;
    readonly footageFrames?: ReadonlyMap<string, number>;
  }
}

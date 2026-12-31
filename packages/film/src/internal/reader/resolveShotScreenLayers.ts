import type {
  IAutoMovieFilmView,
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerShot,
} from "@automovie/interface";

import { findShotScreenCycle } from "./findShotScreenCycle";
import { resolveScreenLayerClock } from "./resolveScreenLayerClock";

/**
 * Resolve dynamic screen layers (`shot`, `footage`, `feed`) for one shot at
 * `screenSecond`, checking for direct or indirect shot self-reference cycles,
 * enforcing single-level depth (drawing the graphic background for any nested
 * screen inside a shown shot), and reporting missing footage frames (#8801 G3).
 */
export function resolveShotScreenLayers(props: {
  readonly shots: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>;
  readonly shotId: string;
  readonly screenSecond: number;
  readonly depth?: number;
  readonly footageFrames?: ReadonlyMap<string, number>;
}): {
  readonly success: boolean;
  readonly layers: readonly resolveShotScreenLayers.IResolvedLayer[];
  readonly findings: readonly { readonly path: string; readonly reason: string }[];
} {
  const depth: number = props.depth ?? 0;
  const current: resolveShotScreenLayers.IShotDeclaration | undefined =
    props.shots.get(props.shotId);
  if (current === undefined) {
    return {
      success: false,
      layers: [],
      findings: [
        {
          path: `shots.${props.shotId}`,
          reason: `Unknown shot "${props.shotId}".`,
        },
      ],
    };
  }

  const resolved: resolveShotScreenLayers.IResolvedLayer[] = [];
  const findings: { readonly path: string; readonly reason: string }[] = [];

  for (let i: number = 0; i < current.layers.length; ++i) {
    const layer: resolveShotScreenLayers.DynamicLayer = current.layers[i]!;
    const path: string = `shots.${props.shotId}.layers[${i}]`;

    // Depth >= 1: a screen standing inside a shown shot draws its graphic background only.
    if (depth >= 1) {
      resolved.push({
        index: i,
        kind: layer.kind,
        renderBackgroundOnly: true,
        dark: false,
        sourceSecond: null,
        frameIndex: null,
      });
      continue;
    }

    if (layer.kind === "feed") {
      resolved.push({
        index: i,
        kind: "feed",
        renderBackgroundOnly: false,
        dark: false,
        sourceSecond: props.screenSecond,
        frameIndex: null,
      });
      continue;
    }

    if (layer.kind === "shot") {
      const cycle: readonly string[] | null = findShotScreenCycle(
        props.shots,
        props.shotId,
        layer.shot,
      );
      if (cycle !== null) {
        findings.push({
          path: `${path}.shot`,
          reason: `Shot screen forms a self-reference cycle: ${cycle.join(" -> ")}.`,
        });
        continue;
      }
      const targetShot: resolveShotScreenLayers.IShotDeclaration | undefined =
        props.shots.get(layer.shot);
      if (targetShot === undefined) {
        findings.push({
          path: `${path}.shot`,
          reason: `Screen references unknown shot "${layer.shot}".`,
        });
        continue;
      }
      const effectiveEnd: number | undefined =
        layer.trimEnd !== undefined && targetShot.duration !== undefined
          ? Math.min(layer.trimEnd, targetShot.duration)
          : (layer.trimEnd ?? targetShot.duration);
      const start: number = layer.trimStart ?? 0;
      const rate: number = layer.rate ?? 1;
      const rawOverflow: boolean =
        props.screenSecond === Infinity ||
        props.screenSecond === -Infinity ||
        start + props.screenSecond * rate === Infinity ||
        start + props.screenSecond * rate === -Infinity;
      if (
        start < 0 ||
        start === Infinity ||
        rate <= 0 ||
        rate === Infinity ||
        (effectiveEnd !== undefined &&
          (effectiveEnd === Infinity || effectiveEnd <= start)) ||
        rawOverflow
      ) {
        findings.push({
          path,
          reason: rawOverflow
            ? `Shot screen clock overflows finite seconds at screen second ${props.screenSecond}.`
            : `Shot screen layer has an invalid trim span or playback rate.`,
        });
        resolved.push({
          index: i,
          kind: "shot",
          renderBackgroundOnly: false,
          dark: true,
          shot: layer.shot,
          sourceSecond: null,
          frameIndex: null,
        });
        continue;
      }
      const clocked = resolveScreenLayerClock({
        screenSecond: props.screenSecond,
        ...(layer.trimStart === undefined ? {} : { trimStart: layer.trimStart }),
        ...(effectiveEnd === undefined ? {} : { trimEnd: effectiveEnd }),
        ...(targetShot.duration === undefined ? {} : { sourceDuration: targetShot.duration }),
        ...(layer.rate === undefined ? {} : { rate: layer.rate }),
        afterEnd: layer.afterEnd,
      });
      resolved.push({
        index: i,
        kind: "shot",
        renderBackgroundOnly: false,
        dark: clocked.dark,
        shot: layer.shot,
        sourceSecond: clocked.sourceSecond,
        frameIndex: null,
      });
      continue;
    }

    // layer.kind === "footage"
    if (layer.fps <= 0 || layer.fps === Infinity) {
      findings.push({
        path: `${path}.fps`,
        reason: "Footage layer fps must be positive.",
      });
      continue;
    }
    const availableFrames: number | undefined =
      layer.source.type === "sequence"
        ? layer.source.frames.length
        : props.footageFrames?.get(layer.source.asset);
    const sourceDuration: number | undefined =
      availableFrames !== undefined ? availableFrames / layer.fps : undefined;
    const fStart: number = layer.trimStart ?? 0;
    const fRate: number = layer.rate ?? 1;
    const fEnd: number | undefined = layer.trimEnd ?? sourceDuration;
    const fOverflow: boolean =
      props.screenSecond === Infinity ||
      props.screenSecond === -Infinity ||
      fStart + props.screenSecond * fRate === Infinity ||
      fStart + props.screenSecond * fRate === -Infinity;
    if (
      fStart < 0 ||
      fStart === Infinity ||
      fRate <= 0 ||
      fRate === Infinity ||
      (fEnd !== undefined && (fEnd === Infinity || fEnd <= fStart)) ||
      fOverflow
    ) {
      findings.push({
        path,
        reason: fOverflow
          ? `Footage screen clock overflows finite seconds at screen second ${props.screenSecond}.`
          : `Footage screen layer has an invalid trim span or playback rate.`,
      });
      resolved.push({
        index: i,
        kind: "footage",
        renderBackgroundOnly: false,
        dark: true,
        sourceSecond: null,
        frameIndex: null,
      });
      continue;
    }
    const clocked = resolveScreenLayerClock({
      screenSecond: props.screenSecond,
      ...(layer.trimStart === undefined ? {} : { trimStart: layer.trimStart }),
      ...(layer.trimEnd === undefined ? {} : { trimEnd: layer.trimEnd }),
      ...(sourceDuration === undefined ? {} : { sourceDuration }),
      ...(layer.rate === undefined ? {} : { rate: layer.rate }),
      afterEnd: layer.afterEnd,
    });
    if (clocked.dark || clocked.sourceSecond === null) {
      resolved.push({
        index: i,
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
      findings.push({
        path,
        reason: `Footage has no frame at source second ${clocked.sourceSecond} (frame ${frameIndex}, available ${availableFrames}).`,
      });
      resolved.push({
        index: i,
        kind: "footage",
        renderBackgroundOnly: false,
        dark: true,
        sourceSecond: clocked.sourceSecond,
        frameIndex: null,
      });
      continue;
    }
    resolved.push({
      index: i,
      kind: "footage",
      renderBackgroundOnly: false,
      dark: false,
      sourceSecond: clocked.sourceSecond,
      frameIndex,
    });
  }

  return {
    success: findings.length === 0,
    layers: resolved,
    findings,
  };
}

export namespace resolveShotScreenLayers {
  export type DynamicLayer =
    | IAutoMovieSurfaceGraphicLayerFeed
    | IAutoMovieSurfaceGraphicLayerShot
    | IAutoMovieSurfaceGraphicLayerFootage;

  export interface IShotDeclaration {
    /** The first bound occurrence, including when its preparation fails. */
    readonly entryId?: string;
    readonly duration?: number;
    readonly layers: readonly DynamicLayer[];
  }

  export type IResolvedLayer = IAutoMovieFilmView.IScreenLayer;
}

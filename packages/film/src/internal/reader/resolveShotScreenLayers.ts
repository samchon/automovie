import type {
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerShot,
} from "@automovie/interface";

import { resolveScreenLayerClock } from "./resolveScreenLayerClock";

type ScreenDynamicLayer =
  | IAutoMovieSurfaceGraphicLayerFeed
  | IAutoMovieSurfaceGraphicLayerShot
  | IAutoMovieSurfaceGraphicLayerFootage;

interface IShotScreenDeclaration {
  readonly duration: number;
  readonly layers: readonly ScreenDynamicLayer[];
}

interface IResolvedScreenLayer {
  readonly index: number;
  readonly kind: ScreenDynamicLayer["kind"];
  readonly renderBackgroundOnly: boolean;
  readonly dark: boolean;
  readonly shot?: string;
  readonly sourceSecond: number | null;
  readonly frameIndex: number | null;
}

/**
 * Resolve dynamic screen layers (`shot`, `footage`, `feed`) for one shot at
 * `screenSecond`, checking for direct or indirect shot self-reference cycles,
 * enforcing single-level depth (drawing the graphic background for any nested
 * screen inside a shown shot), and reporting missing footage frames (#8801 G3).
 */
export function resolveShotScreenLayers(props: {
  readonly shots: ReadonlyMap<string, IShotScreenDeclaration>;
  readonly shotId: string;
  readonly screenSecond: number;
  readonly depth?: number;
  readonly footageFrames?: ReadonlyMap<string, number>;
}): {
  readonly success: boolean;
  readonly layers: readonly IResolvedScreenLayer[];
  readonly findings: readonly { readonly path: string; readonly reason: string }[];
} {
  const depth: number = props.depth ?? 0;
  const current: IShotScreenDeclaration | undefined = props.shots.get(
    props.shotId,
  );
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

  const resolved: IResolvedScreenLayer[] = [];
  const findings: { readonly path: string; readonly reason: string }[] = [];

  for (let i: number = 0; i < current.layers.length; ++i) {
    const layer: ScreenDynamicLayer = current.layers[i]!;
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
      const cycle: readonly string[] | null = findShotCycle(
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
      const targetShot: IShotScreenDeclaration | undefined = props.shots.get(
        layer.shot,
      );
      if (targetShot === undefined) {
        findings.push({
          path: `${path}.shot`,
          reason: `Screen references unknown shot "${layer.shot}".`,
        });
        continue;
      }
      const clocked = resolveScreenLayerClock({
        screenSecond: props.screenSecond,
        ...(layer.trimStart === undefined ? {} : { trimStart: layer.trimStart }),
        ...(layer.trimEnd === undefined ? {} : { trimEnd: layer.trimEnd }),
        sourceDuration: targetShot.duration,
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

function findShotCycle(
  shots: ReadonlyMap<string, IShotScreenDeclaration>,
  rootId: string,
  startTarget: string,
): readonly string[] | null {
  const stack: string[] = [rootId];
  const visited: Set<string> = new Set();

  function dfs(current: string): readonly string[] | null {
    if (current === rootId) return [...stack, rootId];
    if (visited.has(current)) return null;
    visited.add(current);
    stack.push(current);
    const decl: IShotScreenDeclaration | undefined = shots.get(current);
    if (decl !== undefined) {
      for (const layer of decl.layers) {
        if (layer.kind !== "shot") continue;
        const hit = dfs(layer.shot);
        if (hit !== null) return hit;
      }
    }
    stack.pop();
    return null;
  }

  return dfs(startTarget);
}

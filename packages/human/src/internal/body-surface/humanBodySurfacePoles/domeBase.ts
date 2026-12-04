import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanSurfaceContext, IAutoMovieHumanSurfacePole, IAutoMovieLoftChain } from "@automovie/interface";
import "../../../generation/AutoMovieHumanBodySurfaceRead";
import { readHumanCapHeight } from "../AutoMovieHumanBodySurfacePolesData";

import { FLOOR } from "./FLOOR";
import { ASPECT } from "./ASPECT";

export function domeBase(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  end: "top" | "bottom",
): number | null {
  if (readHumanCapHeight(target, end) !== null) return null;
  const calibrated: IAutoMovieHumanSurfacePole | undefined =
    context.poles.get(target.name + ":" + end);
  if (calibrated?.critical !== true) return null;
  const layers: readonly IAutoMovieLoftChain.ILayer[] = target.layers;
  const probes: number[] = Array.from(
    { length: 32 },
    (_: unknown, i: number): number => (2 * Math.PI * i) / 32,
  );
  function measure(y: number): [number, [number, number, number]] {
    const ring: [number, number, number][] = AutoMovieEngineLoftChain.ring(
      target,
      y,
      probes,
    );
    const c: [number, number, number] = [0, 1, 2].map(
      (k: number): number =>
        ring.reduce(
          (sum: number, p: [number, number, number]): number => sum + p[k]!,
          0,
        ) / ring.length,
    ) as [number, number, number];
    const radius: number =
      ring.reduce(
        (sum: number, p: [number, number, number]): number =>
          sum + Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]),
        0,
      ) / ring.length;
    return [radius, c];
  }
  const radii: number[] = layers.map(
    (l: IAutoMovieLoftChain.ILayer): number => measure(l.y)[0],
  );
  const sorted: number[] = [...radii].sort(
    (a: number, b: number): number => a - b,
  );
  const floor: number = FLOOR * sorted[sorted.length >> 1]!;
  const order: number[] = layers.map((_: unknown, k: number): number =>
    end === "bottom" ? k : layers.length - 1 - k,
  );
  if (radii[order[0]!]! >= floor) return null;
  const k: number | undefined = order.find(
    (i: number): boolean => radii[i]! >= floor,
  );
  if (k === undefined || k === order[order.length - 1]) return null;
  const [radius, centre] = measure(layers[k]!.y);
  const apex: number = Math.hypot(
    calibrated.point[0] - centre[0],
    calibrated.point[1] - centre[1],
    calibrated.point[2] - centre[2],
  );
  return apex >= ASPECT * radius ? layers[k]!.y : null;
}

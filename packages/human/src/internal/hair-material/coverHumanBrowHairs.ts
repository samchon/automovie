import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IHumanBrowHair } from "./IHumanBrowHair";

/**
 * Draw tapered hairs onto a canvas of linear colour and opacity.
 *
 * Ported from `_coverage` in CharBaby's blender/brow_atlas.py at 047e164d (MIT,
 * Copyright (c) 2026 charbaby contributors). Each hair gives a pixel its most
 * opaque nearest point once. A pixel's colour is the mean of its hairs weighted
 * by opacity, and its opacity is what their layers together block.
 *
 * @param canvas Four values per pixel, linear colour and opacity; written only
 *   where a hair lies.
 * @param width Pixels along the strip.
 * @param hairs Hairs of the strip.
 */
export function coverHumanBrowHairs(
  canvas: Float64Array,
  width: number,
  hairs: readonly IHumanBrowHair[],
): void {
  const height: number = canvas.length / (4 * width);
  const totalPixels: number = width * height;
  const sums: Float64Array = new Float64Array(canvas.length);
  const clear: Float64Array = new Float64Array(totalPixels).fill(1);
  const bestAlpha: Float64Array = new Float64Array(totalPixels);
  const touched: Int32Array = new Int32Array(totalPixels);
  for (const hair of hairs) {
    const { points, width: thick, color, opacity }: IHumanBrowHair = hair;
    if (opacity <= 0) continue;
    let touchedCount: number = 0;
    const segments: number = points.length - 1;
    for (let segment: number = 0; segment < segments; ++segment) {
      const [ax, ay]: readonly [number, number] = points[segment]!;
      const [bx, by]: readonly [number, number] = points[segment + 1]!;
      const dx: number = bx - ax;
      const dy: number = by - ay;
      const size: number = Math.max(dx * dx + dy * dy, 1e-7);
      // No hair is wider than the two pixels the source pads a segment by.
      const left: number = Math.max(0, Math.floor(Math.min(ax, bx) - 2));
      const right: number = Math.min(width - 1, Math.ceil(Math.max(ax, bx) + 2));
      const bottom: number = Math.max(0, Math.floor(Math.min(ay, by) - 2));
      const top: number = Math.min(height - 1, Math.ceil(Math.max(ay, by) + 2));
      const maxRadiusSq: number = (0.5 * thick + 0.5) * (0.5 * thick + 0.5);
      for (let y: number = bottom; y <= top; ++y) {
        const row: number = y * width;
        const dyA: number = y - ay;
        for (let x: number = left; x <= right; ++x) {
          const dxA: number = x - ax;
          const t: number = clamp((dxA * dx + dyA * dy) / size);
          const rx: number = dxA - t * dx;
          const ry: number = dyA - t * dy;
          if (rx * rx + ry * ry >= maxRadiusSq) continue;
          const s: number = (segment + t) / segments;
          const radius: number =
            0.5 * thick * (1 - 0.91 * AutoMovieGeometryMath.pow(s, 1.65));
          const away: number = Math.hypot(rx, ry);
          const alpha: number = clamp(radius + 0.5 - away) * clamp(2 * radius) *
            clamp(0.45 + 9 * s) * Math.min(1, 14 * (1 - s)) * opacity;
          const pixel: number = row + x;
          const prior: number = bestAlpha[pixel]!;
          if (alpha > prior) {
            if (prior === 0) touched[touchedCount++] = pixel;
            bestAlpha[pixel] = alpha;
          }
        }
      }
    }
    for (let i: number = 0; i < touchedCount; ++i) {
      const pixel: number = touched[i]!;
      const alpha: number = bestAlpha[pixel]!;
      bestAlpha[pixel] = 0;
      const base: number = 4 * pixel;
      sums[base]! += alpha * color[0]!;
      sums[base + 1]! += alpha * color[1]!;
      sums[base + 2]! += alpha * color[2]!;
      sums[base + 3]! += alpha;
      clear[pixel]! *= 1 - alpha;
    }
  }
  for (let pixel: number = 0; pixel < clear.length; ++pixel) {
    const total: number = sums[4 * pixel + 3]!;
    if (total <= 0) continue;
    for (let c: number = 0; c < 3; ++c)
      canvas[4 * pixel + c] = sums[4 * pixel + c]! / total;
    canvas[4 * pixel + 3] = 1 - clear[pixel]!;
  }
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

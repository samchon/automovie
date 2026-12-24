import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionPolygon,
} from "@automovie/interface";

import type { ICompiledLoop } from "./ICompiledLoop";
import { SWEEP_PARAMETER_SAMPLES } from "./SWEEP_PARAMETER_SAMPLES";
import { interpolateMonotone } from "./interpolateMonotone";
import { parameterizeSweepSection } from "./parameterizeSweepSection";

/**
 * Compile one loop of a sweep by parameter.
 *
 * Each station's curve is sampled at the same parameters; each sample is
 * carried along the spine by a shape-preserving cubic, linear between samples.
 */
export function compileLoop(
  sections: IAutoMovieSweepSection[],
  knots: number[],
  loop: number,
): ICompiledLoop {
  const polygon: boolean = sections[0]!.type === "polygon";
  const count: number = polygon
    ? (sections[0] as IAutoMovieSweepSectionPolygon).points.length
    : SWEEP_PARAMETER_SAMPLES;
  const samples: IAutoMovieSweepSection.IPoint[][] = sections.map(
    (
      section: IAutoMovieSweepSection,
      k: number,
    ): IAutoMovieSweepSection.IPoint[] => {
      if (section.type === "radial")
        throw new Error("radial sections need direction correspondence");
      if (
        (section.type === "polygon") !== polygon ||
        (polygon &&
          (section as IAutoMovieSweepSectionPolygon).points.length !== count)
      )
        throw new Error(
          `sweep station ${k} loop ${loop} must be a polygon of ${count} corners like station 0, or a curve like it`,
        );
      const curve: IAutoMovieParameterizeSweepSection.IResult =
        parameterizeSweepSection(section);
      return Array.from(
        { length: count },
        (_: unknown, j: number): IAutoMovieSweepSection.IPoint =>
          curve.point(j / count),
      );
    },
  );
  function axis(key: "x" | "y"): Array<(u: number) => number> {
    return Array.from(
      { length: count },
      (_: unknown, j: number): ((u: number) => number) =>
        interpolateMonotone({
          knots,
          values: samples.map(
            (s: IAutoMovieSweepSection.IPoint[]): number => s[j]![key],
          ),
        }),
    );
  }
  const xs: Array<(u: number) => number> = axis("x");
  const ys: Array<(u: number) => number> = axis("y");
  function hypot2(px: number, py: number): number {
    const absX: number = px < 0 ? -px : px;
    const absY: number = py < 0 ? -py : py;
    const max: number = absX > absY ? absX : absY;
    if (max === 0) return 0;
    if (max > 1e-150 && max < 1e150) return Math.sqrt(px * px + py * py);
    return Math.hypot(px, py);
  }
  return {
    point: (u: number, v: number): IAutoMovieSweepSection.IPoint => {
      const x: number = (v - Math.floor(v)) * count;
      const j: number = Math.min(count - 1, Math.floor(x));
      const t: number = x - j;
      const ax: number = xs[j]!(u);
      const ay: number = ys[j]!(u);
      if (t === 0) return { x: ax, y: ay };
      const l: number = j + 1 === count ? 0 : j + 1;
      return { x: ax + (xs[l]!(u) - ax) * t, y: ay + (ys[l]!(u) - ay) * t };
    },
    prepareRow: (
      u: number,
    ): {
      point: (v: number) => IAutoMovieSweepSection.IPoint;
      radius: (v: number) => number;
    } => {
      const rowX: Float64Array = new Float64Array(count);
      const rowY: Float64Array = new Float64Array(count);
      if (count <= 64) {
        for (let k: number = 0; k < count; ++k) {
          rowX[k] = xs[k]!(u);
          rowY[k] = ys[k]!(u);
        }
        return {
          point: (v: number): IAutoMovieSweepSection.IPoint => {
            const x: number = (v - Math.floor(v)) * count;
            const j: number = Math.min(count - 1, Math.floor(x));
            const t: number = x - j;
            const ax: number = rowX[j]!;
            const ay: number = rowY[j]!;
            if (t === 0) return { x: ax, y: ay };
            const l: number = j + 1 === count ? 0 : j + 1;
            return {
              x: ax + (rowX[l]! - ax) * t,
              y: ay + (rowY[l]! - ay) * t,
            };
          },
          radius: (v: number): number => {
            const x: number = (v - Math.floor(v)) * count;
            const j: number = Math.min(count - 1, Math.floor(x));
            const t: number = x - j;
            const ax: number = rowX[j]!;
            const ay: number = rowY[j]!;
            if (t === 0) return hypot2(ax, ay);
            const l: number = j + 1 === count ? 0 : j + 1;
            return hypot2(
              ax + (rowX[l]! - ax) * t,
              ay + (rowY[l]! - ay) * t,
            );
          },
        };
      }
      const filled: Uint8Array = new Uint8Array(count);
      function read(k: number): void {
        if (filled[k] !== 0) return;
        rowX[k] = xs[k]!(u);
        rowY[k] = ys[k]!(u);
        filled[k] = 1;
      }
      return {
        point: (v: number): IAutoMovieSweepSection.IPoint => {
          const x: number = (v - Math.floor(v)) * count;
          const j: number = Math.min(count - 1, Math.floor(x));
          const t: number = x - j;
          read(j);
          const ax: number = rowX[j]!;
          const ay: number = rowY[j]!;
          if (t === 0) return { x: ax, y: ay };
          const l: number = j + 1 === count ? 0 : j + 1;
          read(l);
          return {
            x: ax + (rowX[l]! - ax) * t,
            y: ay + (rowY[l]! - ay) * t,
          };
        },
        radius: (v: number): number => {
          const x: number = (v - Math.floor(v)) * count;
          const j: number = Math.min(count - 1, Math.floor(x));
          const t: number = x - j;
          read(j);
          const ax: number = rowX[j]!;
          const ay: number = rowY[j]!;
          if (t === 0) return hypot2(ax, ay);
          const l: number = j + 1 === count ? 0 : j + 1;
          read(l);
          return hypot2(
            ax + (rowX[l]! - ax) * t,
            ay + (rowY[l]! - ay) * t,
          );
        },
      };
    },
  };
}

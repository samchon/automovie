import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionPolygon,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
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
  /** The value at loop place `v`, linear between those at the two samples about it. */
  function between(value: (sample: number) => number, v: number): number {
    const x: number = (v - Math.floor(v)) * count;
    const j: number = Math.min(count - 1, Math.floor(x));
    const t: number = x - j;
    const own: number = value(j);
    return t === 0
      ? own
      : own + (value(j + 1 === count ? 0 : j + 1) - own) * t;
  }
  return {
    point: (u: number, v: number): IAutoMovieSweepSection.IPoint => ({
      x: between((k: number): number => xs[k]!(u), v),
      y: between((k: number): number => ys[k]!(u), v),
    }),
    prepareRow: (
      u: number,
    ): {
      point: (v: number) => IAutoMovieSweepSection.IPoint;
      radius: (v: number) => number;
    } => {
      const rowX: Float64Array = new Float64Array(count);
      const rowY: Float64Array = new Float64Array(count);
      const filled: Uint8Array = new Uint8Array(count);
      function read(k: number): void {
        if (filled[k] !== 0) return;
        rowX[k] = xs[k]!(u);
        rowY[k] = ys[k]!(u);
        filled[k] = 1;
      }
      function readX(k: number): number {
        read(k);
        return rowX[k]!;
      }
      function readY(k: number): number {
        read(k);
        return rowY[k]!;
      }
      return {
        point: (v: number): IAutoMovieSweepSection.IPoint => ({
          x: between(readX, v),
          y: between(readY, v),
        }),
        radius: (v: number): number => hypotBinary64(between(readX, v), between(readY, v)),
      };
    },
  };
}

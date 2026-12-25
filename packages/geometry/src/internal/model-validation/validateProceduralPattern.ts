import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import type { IViolationAppendSurfaceItemsSink } from "../validation-diagnostics/IViolationAppendSurfaceItemsSink";

import { validateFractal } from "./validateFractal";

/**
 * Admit a procedural pattern: streams within [0, 2³² − 1], at least one octave
 * of positive lacunarity and gain, nonzero directions, at least one operand and
 * ramp keys in strictly ascending order.
 */
export function validateProceduralPattern(
  pattern: IAutoMovieProceduralPattern,
  path: string,
  collector: IViolationAppendSurfaceItemsSink,
): void {
  function place(at: IAutoMovieProceduralPattern.IPlace): void {
    for (const axis of ["x", "y", "z"] as const)
      validateProceduralPattern(at[axis], `${path}.at.${axis}`, collector);
  }
  function stream(layer: number): void {
    collector.range(`${path}.layer`, layer, 0, 4294967295, "pattern layer");
  }
  switch (pattern.type) {
    case "constant":
      return;
    case "coordinate":
      collector.direction(
        `${path}.direction`,
        pattern.direction,
        "pattern direction",
      );
      return;
    case "noise":
      validateFractal(pattern, path, collector);
      place(pattern.at);
      return;
    case "cells":
    case "random":
      stream(pattern.layer);
      place(pattern.at);
      return;
    case "floor":
    case "sine":
      validateProceduralPattern(pattern.of, `${path}.of`, collector);
      return;
    case "ramp":
      if (pattern.keys.length === 0)
        collector.push(
          "range",
          `${path}.keys`,
          "a ramp needs at least one key",
          0,
        );
      pattern.keys.forEach(
        (key: IAutoMovieProceduralPattern.IRampKey, index: number): void => {
          if (index !== 0 && key.at <= pattern.keys[index - 1]!.at)
            collector.push(
              "range",
              `${path}.keys[${index}].at`,
              "ramp keys stand in strictly ascending order",
              key.at,
            );
        },
      );
      validateProceduralPattern(pattern.of, `${path}.of`, collector);
      return;
    case "length":
    case "maximum":
    case "minimum":
    case "product":
    case "sum":
      if (pattern.of.length === 0)
        collector.push(
          "range",
          `${path}.of`,
          `a ${pattern.type} needs at least one operand`,
          0,
        );
      pattern.of.forEach(
        (node: IAutoMovieProceduralPattern, index: number): void =>
          validateProceduralPattern(node, `${path}.of[${index}]`, collector),
      );
  }
}

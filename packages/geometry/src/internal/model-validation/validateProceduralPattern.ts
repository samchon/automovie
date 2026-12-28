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
  const clean: Set<IAutoMovieProceduralPattern> = new Set();
  visit(pattern, path);

  function visit(
    node: IAutoMovieProceduralPattern,
    currentPath: string,
  ): void {
    if (clean.has(node)) return;
    const before: number = collector.items.length;
    switch (node.type) {
      case "constant":
        break;
      case "coordinate":
        collector.direction(
          `${currentPath}.direction`,
          node.direction,
          "pattern direction",
        );
        break;
      case "noise":
        validateFractal(node, currentPath, collector);
        place(node.at, currentPath);
        break;
      case "cells":
      case "random":
        collector.range(
          `${currentPath}.layer`,
          node.layer,
          0,
          4294967295,
          "pattern layer",
        );
        place(node.at, currentPath);
        break;
      case "floor":
      case "sine":
        visit(node.of, `${currentPath}.of`);
        break;
      case "ramp":
        if (node.keys.length === 0)
          collector.push(
            "range",
            `${currentPath}.keys`,
            "a ramp needs at least one key",
            0,
          );
        for (let index: number = 0; index < node.keys.length; ++index) {
          const key: IAutoMovieProceduralPattern.IRampKey = node.keys[index]!;
          if (index !== 0 && key.at <= node.keys[index - 1]!.at)
            collector.push(
              "range",
              `${currentPath}.keys[${index}].at`,
              "ramp keys stand in strictly ascending order",
              key.at,
            );
        }
        visit(node.of, `${currentPath}.of`);
        break;
      case "length":
      case "maximum":
      case "minimum":
      case "product":
      case "sum":
        if (node.of.length === 0)
          collector.push(
            "range",
            `${currentPath}.of`,
            `a ${node.type} needs at least one operand`,
            0,
          );
        for (let index: number = 0; index < node.of.length; ++index)
          visit(node.of[index]!, `${currentPath}.of[${index}]`);
        break;
    }
    if (collector.items.length === before) clean.add(node);
  }

  function place(
    at: IAutoMovieProceduralPattern.IPlace,
    currentPath: string,
  ): void {
    visit(at.x, `${currentPath}.at.x`);
    visit(at.y, `${currentPath}.at.y`);
    visit(at.z, `${currentPath}.at.z`);
  }
}

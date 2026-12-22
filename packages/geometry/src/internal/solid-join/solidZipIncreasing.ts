import type { IAutoMovieSolidZip } from "@automovie/interface";

import { solidCycleReduce } from "../solid-cycle/solidCycleReduce";
import { SOLID_ZIP_TWO_PI } from "./SOLID_ZIP_TWO_PI";
import { solidZipWrap } from "./solidZipWrap";

export function solidZipIncreasing(
  s: IAutoMovieSolidZip.ISequence,
): IAutoMovieSolidZip.ISequence {
  const n: number = s.vertices.length;

  // The turning sense from the summed wrapped steps.
  let turn: number = 0;
  for (let k: number = 0; k < n; k++)
    turn += solidZipWrap(s.angles[(k + 1) % n]! - s.angles[k]!);
  const order: number[] = Array.from(
    { length: n },
    (_: unknown, k: number): number => (turn >= 0 ? k : n - 1 - k),
  );

  // Start at the least parameter reduced to one turn.
  let start: number = 0;
  for (let k: number = 1; k < n; k++)
    if (
      solidCycleReduce(s.angles[order[k]!]!, SOLID_ZIP_TWO_PI) <
      solidCycleReduce(s.angles[order[start]!]!, SOLID_ZIP_TWO_PI)
    )
      start = k;
  const vertices: number[] = [];
  const angles: number[] = [];
  let previous: number = solidCycleReduce(
    s.angles[order[start]!]!,
    SOLID_ZIP_TWO_PI,
  );
  for (let k: number = 0; k < n; k++) {
    const at: number = order[(start + k) % n]!;
    const value: number =
      k === 0
        ? previous
        : previous + solidCycleReduce(s.angles[at]! - previous, SOLID_ZIP_TWO_PI);
    vertices.push(s.vertices[at]!);
    angles.push(value);
    previous = value;
  }
  return { vertices, angles };
}

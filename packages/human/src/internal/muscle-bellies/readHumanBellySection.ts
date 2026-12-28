import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";

/**
 * Read a belly's section between its given ones by a cubic that passes through
 * them. A place past an end reads the end's section.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the profile of a contour of the
 *   lower leg
 */
export function readHumanBellySection(
  sections: readonly IHumanMuscleBelly.ISection[],
  place: number,
): IHumanMuscleBelly.ISection {
  const at: number = Math.min(
    sections.at(-1)!.at,
    Math.max(sections[0]!.at, place),
  );
  let j: number = 1;
  while (sections[j]!.at < at) ++j;
  const a: IHumanMuscleBelly.ISection = sections[j - 1]!;
  const b: IHumanMuscleBelly.ISection = sections[j]!;
  const before: IHumanMuscleBelly.ISection = sections[j - 2] ?? a;
  const after: IHumanMuscleBelly.ISection = sections[j + 1] ?? b;
  const span: number = b.at - a.at;
  const u: number = (at - a.at) / span;
  // All four coordinates belong to the same interval and use the
  // same Hermite weights. Keep the divisions in the slope terms.
  const middle = AutoMovieGeometryUnitStepOperations.smoothstep(u);
  const rest = 1 - u;
  const tangent = span * u * rest;
  const beforeSpan = b.at - before.at;
  const afterSpan = after.at - a.at;
  return {
    at,
    out: read("out"),
    front: read("front"),
    width: read("width"),
    depth: read("depth"),
  };

  function read(key: "out" | "front" | "width" | "depth"): number {
    const start = a[key];
    const end = b[key];
    const left = (end - before[key]) / beforeSpan;
    const right = (after[key] - start) / afterSpan;
    return start + (end - start) * middle + tangent * (rest * left - u * right);
  }
}

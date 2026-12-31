import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/** Check whether `sketches` contains every required anatomical part. */
export function hasCompleteHumanSketches(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  required: readonly string[],
): boolean {
  for (let i: number = 0; i < required.length; ++i) {
    if (sketches[required[i]!] === undefined) return false;
  }
  return true;
}

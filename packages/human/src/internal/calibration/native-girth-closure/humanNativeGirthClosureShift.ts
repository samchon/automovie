import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionClamp } from "../../conic/conic-section/humanConicSectionClamp";
import { humanConicSectionOffsets } from "../../conic/conic-section/humanConicSectionOffsets";

/**
 * A section's field vector with every fullness share (each median's `f`, each arc's shoulder) moved by `fullness` on its logit.
 *
 * @param values The section's field vector.
 * @param layout Its layout.
 * @param fullness The scalar added to each share's logit; zero returns a copy of the given numbers.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The logit is the monotone map of a share in (0, 1) onto the line, so one addition moves every share the same way, keeps it a share and keeps two shares' order. Each share is first confined to the model's own bounds (`AutoMovieHumanConicSection.clamp`), which is what the chain reads.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the layout's anchors and one over its arcs.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An inflection's share and a feature's place are not fullness and are left; a field vector shorter than its layout is refused.
 * @evidence contracts/development/common.md#meaningful-documentation Names which fields move and what zero returns.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the section's fields.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one fresh array.
 */
export function humanNativeGirthClosureShift(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout, fullness: number): number[] {
  const { at, shoulders }: { at: number[]; shoulders: number } = humanConicSectionOffsets(
    layout,
  );
  const arcs: number = layout.mirror
    ? layout.anchors.length - 1
    : layout.anchors.length;
  if (values.length < shoulders + arcs) throw new Error("girth closure: the field vector has " + values.length + " numbers, its layout " + (shoulders + arcs));
  function moved(share: number): number {
    const held: number = humanConicSectionClamp(share);
    return 1 / (1 + Math.exp(-(Math.log(held / (1 - held)) + fullness)));
  }
  const out: number[] = [...values];
  layout.anchors.forEach(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
      if (anchor.kind === "m") out[at[k]!] = moved(values[at[k]!]!);
    },
  );
  for (let arc: number = 0; arc < arcs; ++arc) out[shoulders + arc] = moved(values[shoulders + arc]!);
  return out;
}

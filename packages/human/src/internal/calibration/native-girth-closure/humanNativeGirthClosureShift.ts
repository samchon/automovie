import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionClamp } from "../../conic/conic-section/humanConicSectionClamp";
import { humanConicSectionOffsets } from "../../conic/conic-section/humanConicSectionOffsets";

/**
 * A section's field vector with every fullness share (each median's `f`, each arc's shoulder) moved by `fullness` on its logit.
 *
 * @param values The section's field vector.
 * @param layout Its layout.
 * @param fullness The scalar added to each share's logit; zero returns a copy of the given numbers.
 */
export function humanNativeGirthClosureShift(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
  fullness: number,
): number[] {
  const { at, shoulders }: { at: number[]; shoulders: number } = humanConicSectionOffsets(
    layout,
  );
  const arcs: number = layout.mirror
    ? layout.anchors.length - 1
    : layout.anchors.length;
  if (values.length < shoulders + arcs)
    throw new Error("girth closure: the field vector has " + values.length + " numbers, its layout " + (shoulders + arcs));
  // Logit followed by sigmoid can move a share by one ulp at zero.
  if (fullness === 0) return [...values];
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
  for (let arc: number = 0; arc < arcs; ++arc)
    out[shoulders +
    arc] = moved(values[shoulders + arc]!);
  return out;
}

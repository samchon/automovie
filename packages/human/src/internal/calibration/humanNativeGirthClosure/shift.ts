import type { IAutoMovieHumanConicSection } from "@automovie/interface";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";

export function shift(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout, fullness: number): number[] {
  const { at, shoulders }: { at: number[]; shoulders: number } = AutoMovieHumanConicSection.offsets(
    layout,
  );
  const arcs: number = layout.mirror
    ? layout.anchors.length - 1
    : layout.anchors.length;
  if (values.length < shoulders + arcs) throw new Error("girth closure: the field vector has " + values.length + " numbers, its layout " + (shoulders + arcs));
  function moved(share: number): number {
    const held: number = AutoMovieHumanConicSection.clamp(share);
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

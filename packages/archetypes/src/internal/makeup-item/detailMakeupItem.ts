import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;

/** The radius of each whorl of hairs, from the stem to the tip, in shares of the widest. */
const WHORLS: readonly number[] = [0.5, 0.68, 0.82, 0.93, 1, 0.98, 0.9, 0.78, 0.62, 0.46];

/** The hairs that a wire twists into whorls round a mascara wand. */
const BRUSH: IDetailForm.Dress = turnedForm(WHORLS.flatMap((radius, index) => {
  const [foot, pitch]: readonly number[] = [index / WHORLS.length, 1 / WHORLS.length];
  return [
    [0.72 * radius, foot!], [radius, foot! + 0.3 * pitch!], [radius, foot! + 0.6 * pitch!], [0.72 * radius, foot! + 0.9 * pitch!],
    ...(index === WHORLS.length - 1 ? [[0.3, 1] as const] : []),
  ] as const;
}));

/**
 * The whorled brush of a bare wand whose author states no build. A coat covers the hairs,
 * and hairs that give are no rigid body.
 */
export function detailMakeupItem(
  params: AutoMovieArchetypeMakeupItem.IParams,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  if (params.kind !== "mascaraWand" || params.build || params.mascara || params.give) return [];
  const [width, length] = [quantity<Dimension>("brushDiameter"), quantity<Dimension>("brushLength")];
  return [{
    part: "brush",
    form: BRUSH<Dimension>({ size: { x: width, y: length, z: width }, middle: scaled(0.5, length) }),
  }];
}

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Dimension = AutoMovieArchetypeMakeupItem.Dimension;

/** The radius of each whorl of hairs, from the stem to the tip, in shares of the widest. */
const WHORLS: readonly number[] = [
  0.5, 0.68, 0.82, 0.93, 1, 0.98, 0.9, 0.78, 0.62, 0.46,
];

/** The hairs that a wire twists into whorls round a mascara wand. */
const BRUSH: IDetailForm.Dress = {
  type: "finish",
  unit: "x",
  bodies: [{
    form: {
      type: "turned",
      axis: "y",
      meridian: [
        ...WHORLS.flatMap((radius, index) =>
          ([[0.72, 0], [1, 0.3], [1, 0.6], [0.72, 0.9]] as const).map(([out, along]) => [
            scaled<never>(out, radius),
            quotient<never>(sum<never>(index, along), WHORLS.length),
          ] as const),
        ),
        [0.3, 1],
      ],
    },
  }],
};

/**
 * The whorled brush of a bare wand whose author states no build. A coat covers the hairs,
 * and hairs that give are no rigid body.
 */
export function detailMakeupItem(
  params: AutoMovieArchetypeMakeupItem.IParams,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  if (
    params.kind !== "mascaraWand" ||
    params.build ||
    params.mascara ||
    params.give
  )
    return [];
  return [{ part: "brush", form: BRUSH }];
}

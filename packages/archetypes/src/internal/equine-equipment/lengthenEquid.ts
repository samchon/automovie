import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * The body with the bone lengths its drawn dimensions state laid over its own,
 * each as a fraction of the height at the withers; a body whose profile states
 * none is as it was.
 *
 * @param body The profile's body.
 * @param values The drawn dimensions.
 * @returns The body to build.
 */
export function lengthenEquid(
  body: AutoMovieArchetypeQuadrupedBody.IBody,
  values: Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const { foreDigit, hindCannon, hindDigit, trunkSpan } = values;
  const { fore, hind, trunk } = body.lengths;
  return {
    ...body,
    lengths: {
      fore:
        fore === undefined || foreDigit === undefined
          ? fore
          : [fore[0], fore[1], fore[2], foreDigit],
      hind:
        hind === undefined ||
        (hindCannon === undefined && hindDigit === undefined)
          ? hind
          : [hind[0], hind[1], hindCannon ?? hind[2], hindDigit ?? hind[3]],
      trunk: trunkSpan ?? trunk,
    },
  };
}

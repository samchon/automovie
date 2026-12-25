import type { IAutoMovieRigPose } from "@automovie/interface";

/**
 * State the values of a pose, a number for a channel and a record by axis for a joint.
 *
 * @param given Shares, degrees and metres.
 */
export function stateHumanValues(
  given: Readonly<Record<string, number | Readonly<Record<string, number>>>>,
): readonly IAutoMovieRigPose.IValue[] {
  return Object.entries(given).flatMap(([of, stated]): readonly IAutoMovieRigPose.IValue[] =>
    typeof stated === "number"
      ? [{ coordinate: { of }, value: stated }]
      : Object.entries(stated).map(([axis, value]) => ({ coordinate: { of, axis }, value })),
  );
}

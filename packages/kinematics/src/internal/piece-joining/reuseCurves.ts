import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import { equalCurves } from "../staged-motion/equalCurves";
import { equalNumbers } from "../staged-motion/equalNumbers";

/**
 * Take the curves of an earlier entry wherever a new one holds the same numbers.
 *
 * What is made from curves is kept by their identity. So a way that is laid again as it was lays
 * nothing above it again.
 *
 * @returns The earlier entry itself when nothing in both differs.
 */
export function reuseCurves(
  piece: IMovement.ICorrection,
  before: IMovement.ICorrection | undefined,
): IMovement.ICorrection {
  if (
    before === undefined || before === piece || before.body !== piece.body || before.holder !== piece.holder ||
    before.interval.start !== piece.interval.start || before.interval.end !== piece.interval.end
  )
    return piece;
  const reuse = (
    curve: IAutoMovieStagedCurve | null,
    old: IAutoMovieStagedCurve | null,
  ): IAutoMovieStagedCurve | null => (curve !== null && old !== null && equalCurves(curve, old)
    ? old
    : curve);
  const place: IAutoMovieStagedCurve | null = reuse(piece.place, before.place);
  const attitude: IAutoMovieStagedCurve | null = reuse(
    piece.attitude,
    before.attitude,
  );
  const coordinates: readonly (IAutoMovieStagedCurve | null)[] = piece.coordinates.map(
    (curve, coordinate) => reuse(curve, before.coordinates[coordinate]!),
  );
  const isSame: boolean =
    place === before.place && attitude === before.attitude &&
    piece.parted === before.parted && piece.fadeFrom === before.fadeFrom &&
    equalNumbers(piece.still, before.still) &&
    coordinates.every((curve, coordinate) => curve === before.coordinates[coordinate]);
  return isSame ? before : { ...piece, place, attitude, coordinates };
}

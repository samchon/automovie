import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";

/**
 * Pieces of one matter that weigh a measured mass together, each by its volume.
 *
 * @param kg The mass of all of them, kilograms. Absent, each weighs by its matter.
 * @param pieces The pieces, at least one.
 */
export function splitMass(
  kg: IObjectPart.Measure | undefined,
  pieces: Readonly<Record<string, IObjectPart.IPiece>>,
): Record<string, IObjectPart.IPiece> {
  if (kg === undefined) return { ...pieces };
  const volumeOf = (piece: IObjectPart.IPiece): IObjectPart.Measure => {
    if (piece.volume === undefined)
      throw new Error("splitMass requires an explicit volume on every piece.");
    return piece.volume;
  };
  const whole: IObjectPart.Measure = Object.values(pieces)
    .map(volumeOf)
    .reduce((left, right) => sum<string>(left, right));
  return Object.fromEntries(
    Object.entries(pieces).map(([name, piece]) => [
      name,
      { ...piece, kg: product<string>(kg, quotient<string>(volumeOf(piece), whole)) },
    ]),
  );
}

import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelContact } from "./ILevelContact";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import { cutLevelCurve } from "./cutLevelCurve";
import { placeMassContacts } from "./placeMassContacts";
import { readPolynomial } from "./readPolynomial";

/**
 * Put everything that bears a piece where it is at one of its seconds.
 *
 * @param at Seconds since its begin.
 * @param habit Whether a contact is only the part that is pressed by habit, if it has one.
 * @returns The point that moments are told about, the contacts of the phase in their order
 *   and the place of each hold from that point.
 */
export function placeHeldBearers(
  { level }: Pick<IHeldModel.IGroup, "level">,
  piece: IHeldPiece,
  at: number,
  habit: boolean,
): { readonly about: Vector; readonly contacts: readonly ILevelContact[]; readonly holds: readonly Vector[] } {
  const read = ({ x, y, z }: ILevelPolynomials): Vector => ({
    x: readPolynomial(x, at),
    y: readPolynomial(y, at),
    z: readPolynomial(z, at),
  });
  const about: Vector = read(piece.about);
  return {
    about,
    contacts: placeMassContacts(
      level,
      {
        phase: piece.phase,
        begin: piece.begin,
        length: piece.end - piece.begin,
      },
      at,
      habit,
    ),
    holds: piece.holds.map((hold) =>
      V.subtract(
        read(cutLevelCurve(hold.at, piece, level.turn, level.set)),
        about,
      ),
    ),
  };
}

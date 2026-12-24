import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelContact } from "./ILevelContact";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassPiece } from "./IMassPiece";
import { cutLevelCurve } from "./cutLevelCurve";
import { readPolynomial } from "./readPolynomial";

/**
 * Put the contacts of a piece where they are at one of its seconds.
 *
 * @param at Seconds since its begin.
 * @param habit Whether a contact is only the part that is pressed by habit, if it has one.
 */
export function placeMassContacts(
  { phases, turn }: Pick<ILevelGroup, "phases" | "turn">,
  { phase, begin, length }: Pick<IMassPiece, "phase" | "begin" | "length">,
  at: number,
  habit: boolean,
): readonly ILevelContact[] {
  return phases[phase]!.contacts.map((contact): ILevelContact => {
    const corners: readonly Vector[] = (habit && contact.habit) || contact.corners;
    if (!contact.moves) return { ...contact, corners };
    const { x, y, z }: ILevelPolynomials = cutLevelCurve(contact.moves, { begin, end: begin + length }, turn);
    const way: Vector = { x: readPolynomial(x, at), y: readPolynomial(y, at), z: readPolynomial(z, at) };
    return { ...contact, corners: corners.map((corner) => V.add(corner, way)) };
  });
}

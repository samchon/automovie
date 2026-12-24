import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelContact } from "./ILevelContact";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassPiece } from "./IMassPiece";
import { cutLevelCurve } from "./cutLevelCurve";
import { readContactForces } from "./readContactForces";
import { readPolynomial } from "./readPolynomial";

/**
 * Put the contacts of a piece where they are at one of its seconds, with their forces there.
 *
 * @param at Seconds since its begin.
 * @param habit Whether a contact is only the part that is pressed by habit, if it has one.
 */
export function placeMassContacts(
  { phases, turn, set }: Pick<ILevelGroup, "phases" | "turn" | "set">,
  { phase, begin, length }: Pick<IMassPiece, "phase" | "begin" | "length">,
  at: number,
  habit: boolean,
): readonly ILevelContact[] {
  const span = { begin, end: begin + length };
  return phases[phase]!.contacts.map((contact): ILevelContact => {
    let corners: readonly Vector[] = (habit && contact.habit) || contact.corners;
    let normal: Vector | null = contact.normal;
    if (contact.turns) {
      const read: Float64Array = new Float64Array(4);
      Cubic.readStagedCurve(
        contact.turns,
        begin + at,
        at < length ? "right" : "left",
        read,
      );
      const attitude = Q.normalize({
        x: read[0]!,
        y: read[1]!,
        z: read[2]!,
        w: read[3]!,
      });
      corners = corners.map((corner) => set.enter(Q.rotateVector(attitude, set.leave(corner))));
      normal = normal && turn.enter(Q.rotateVector(attitude, turn.leave(normal)));
    }
    const forces = readContactForces(contact, span, at, turn);
    if (!contact.moves) return { ...contact, ...forces, corners, normal };
    const { x, y, z }: ILevelPolynomials = cutLevelCurve(
      contact.moves,
      span,
      turn,
    );
    const way: Vector = {
      x: readPolynomial(x, at),
      y: readPolynomial(y, at),
      z: readPolynomial(z, at),
    };
    return {
      ...contact,
      ...forces,
      normal,
      corners: corners.map((corner) => V.add(corner, way)),
    };
  });
}

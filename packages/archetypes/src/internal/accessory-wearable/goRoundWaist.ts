import type { IAutoMovieModelBend } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";

/**
 * How a strap lies round a waist, from the front on: once round on the body and every
 * further round a thickness outside the one before it.
 *
 * @param room The oval inside the closed belt.
 * @param thickness The strap's thickness.
 * @returns Nothing for a room or a strap without a size, which the limits of the
 *   belt tell.
 */
export function goRoundWaist(
  room: AutoMovieArchetypeAccessoryWearable.IWaist,
  thickness: number,
): IWaistRound | undefined {
  const { breadth, depth } = room;
  if (![breadth, depth, thickness].every((size) => size > 0 && size < Infinity))
    return undefined;
  const pieces = Array.from({ length: PIECES }, (_, i): IPiece => {
    const from = pieceEnd(i);
    const to = pieceEnd(i + 1);
    const turned = to.heading - from.heading;
    return {
      length: Math.hypot(to.x - from.x, to.y - from.y),
      turn: turned > 0 ? turned : turned + 2 * Math.PI,
    };
  });
  /** One piece in the middle of the strap in its round, counted from 0. */
  const long = ({ length, turn }: IPiece, round: number): number =>
    length + (round + 0.5) * thickness * turn;
  return {
    inside: pieces.reduce((sum, { length }) => sum + length, 0),
    around: pieces.reduce((sum, piece) => sum + long(piece, 0), 0),
    past: (angle) =>
      pieces.reduce(
        (sum, piece, i) =>
          sum + Math.min(1, Math.max(0, (angle * PIECES) / 360 - i)) * long(piece, 1),
        0,
      ),
    closing: (strap) => {
      const form: IAutoMovieModelBend.IRow[] = [];
      let way: number = 0;
      let turned: number = 0;
      for (let i: number = 0; way < strap && strap < Infinity; ++i) {
        const piece = pieces[i % PIECES]!;
        const whole = long(piece, Math.floor(i / PIECES));
        const share = Math.min(1, (strap - way) / whole);
        // The bend counts from the tongue, and the strap goes round from the buckle.
        form.unshift({
          at: 1 - (way + 0.5 * share * whole) / strap,
          bend: piece.turn / whole,
        });
        turned += share * piece.turn;
        way += whole;
      }
      return { turn: (turned * 180) / Math.PI, form };
    },
  };

  /** Where a piece ends, and which way the oval runs there. */
  function pieceEnd(i: number): { x: number; y: number; heading: number } {
    const angle = (2 * Math.PI * i) / PIECES;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    return {
      x: 0.5 * breadth * sin,
      y: 0.5 * depth * cos,
      heading: Math.atan2(depth * sin, breadth * cos),
    };
  }
}

/** A strap round a waist. */
export interface IWaistRound {
  /** Length round the waist itself, metres. */
  inside: number;

  /** Length of the strap once round it, metres. */
  around: number;

  /**
   * Length of the strap on its second round, metres.
   *
   * @param angle How far round the oval it goes from the front, degrees.
   */
  past(angle: number): number;

  /**
   * How a strap that lies flat bends to go round, from its free end on.
   *
   * @param strap Its length, metres.
   */
  closing(strap: number): Required<Pick<IAutoMovieModelBend, "turn" | "form">>;
}

/** One straight piece of the oval. */
interface IPiece {
  length: number;

  /** Its turn against the next one, radians. */
  turn: number;
}

/** Authored fineness: the straight pieces of an oval, five degrees each. */
const PIECES: number = 72;

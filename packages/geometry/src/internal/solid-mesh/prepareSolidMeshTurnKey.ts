import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
const solidMeshConstraintsTurnKey = AutoMovieGeometrySolidMeshOperations.solidMeshConstraintsTurnKey;

/**
 * Prepare the identity of a directed vertex pair with its cover turn.
 *
 * A pair of vertex ids below `bound` joined by a turn of -1, 0 or 1 packs into
 * one integer, so a map keyed by it hashes a number instead of a string. Any
 * other pair or turn, or a `bound` above the packing limit, reads the string
 * identity of `solidMeshConstraintsTurnKey`. Both forms name the pair in the
 * same direction-free way: reversing the pair negates the turn.
 *
 * @param bound One above the largest vertex id the key will see.
 * @returns The identity of a pair and its turn.
 */
export function prepareSolidMeshTurnKey(
  bound: number,
): (a: number, b: number, turn: number) => number | string {
  const packable: boolean =
    Number.isInteger(bound) && bound > 0 && bound <= MAX_PACKED_TURN_BOUND;
  return (a: number, b: number, turn: number): number | string => {
    const forward: boolean = a < b || (a === b && turn > 0);
    const lo: number = forward ? a : b;
    const hi: number = forward ? b : a;
    const signedTurn: number = forward ? turn : -turn;
    if (
      packable &&
      Number.isInteger(lo) &&
      Number.isInteger(hi) &&
      Number.isInteger(signedTurn) &&
      lo >= 0 &&
      hi < bound &&
      signedTurn >= -1 &&
      signedTurn <= 1
    )
      return (lo * bound + hi) * 3 + (signedTurn + 1);
    return solidMeshConstraintsTurnKey(a, b, turn);
  };
}

/**
 * The largest vertex bound whose turn identities pack into one safe integer:
 * `(lo * bound + hi) * 3 + 2` stays below 2^53.
 */
const MAX_PACKED_TURN_BOUND: number = 54_794_158;

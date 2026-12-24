import type {
  IAutoMovieResolvedMass,
  IAutoMovieStagingAnswer,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";
import type { IMassReserves } from "./IMassReserves";
import type { IMassSize } from "./IMassSize";
import type { IMassSpan } from "./IMassSpan";
import type { IMovedMass } from "./IMovedMass";
import type { IWrittenPiece } from "./IWrittenPiece";
import { boundMassPress } from "./boundMassPress";
import { checkEndTurning } from "./checkEndTurning";
import { derivePolynomial } from "./derivePolynomial";
import { enterMassFlight } from "./enterMassFlight";
import { findMassKnot } from "./findMassKnot";
import { jumpMassState } from "./jumpMassState";
import { listMassUntested } from "./listMassUntested";
import { measureMassReserves } from "./measureMassReserves";
import { missLevelWish } from "./missLevelWish";
import { readPolynomial } from "./readPolynomial";
import { sizeMassGroup } from "./sizeMassGroup";
import { solveMassHeight } from "./solveMassHeight";
import { solveMassLevel } from "./solveMassLevel";
import { writeMassPiece } from "./writeMassPiece";

/**
 * Move one group whose contacts lie on one level plane in each phase.
 *
 * The height is found first and gives the level movement its lever. What was found is
 * then written piece by piece, each from its own numbers, so that no error grows along
 * the phases.
 *
 * @returns `null` where this form gives no movement within what bounds it.
 */
export function moveCommonMass(
  group: ILevelGroup,
  bodies: Int32Array,
  tolerance: number,
): IMovedMass | null {
  const { phases, start, repeats, wishes } = group;
  const size: IMassSize = sizeMassGroup(group);
  const heights = solveMassHeight(group, size, tolerance);
  if (heights.findings.length) return null;
  const level: IMassLevel | null = solveMassLevel(
    group,
    heights.spans,
    size,
    tolerance,
  );
  if (!level) return null;
  const { pieces, states } = level;

  const masses: IAutoMovieResolvedMass[] = [];
  let free: boolean = !repeats;
  let turning: Vector | null = null;
  let before: { readonly centre: Vector; readonly velocity: Vector } = start;
  let state: readonly number[] = states[0]!;
  for (const [index, piece] of pieces.entries()) {
    const { phase, height, length } = piece;
    const enters: boolean = phase !== pieces[index - 1]?.phase;
    // Before the first contact everything follows from the start alone.
    if (!free)
      state =
        pieces[index - 1]?.bears === false && !enters ? state : states[index]!;
    else if (enters) state = (["x", "z"] as const).flatMap((axis) => {
      const { kept, place, speed } = jumpMassState(phases[phase]!, axis);
      return [kept * before.centre[axis] + place, kept * before.velocity[axis] + speed];
    });
    if (enters && !piece.bears)
      turning =
        enterMassFlight(group, pieces[index - 1], piece, turning, before, { x: state[0]!, y: height[0]!, z: state[2]! });
    const written: IWrittenPiece | null = writeMassPiece(
      group,
      bodies,
      level,
      index,
      state,
      piece.bears ? null : turning,
      size.length,
      tolerance,
    );
    if (!written) return null;
    masses.push(...written.records);
    ({ state, turning } = written);
    free &&= !piece.bears;
    before = {
      centre: { x: state[0]!, y: readPolynomial(height, length), z: state[2]! },
      velocity: { x: state[1]!, y: readPolynomial(derivePolynomial(height), length), z: state[3]! },
    };
  }

  const ended = checkEndTurning(group, turning, size, tolerance);
  const untested: readonly IAutoMovieStagingAnswer[] = [
    ...listMassUntested(group, level, size.length),
    ...ended.untested,
  ];

  const whole = boundMassPress(group, pieces, false, tolerance);
  if (!whole) return null;
  const { reserves, held }: IMassReserves = measureMassReserves(
    group,
    { ...level, bounds: whole },
    tolerance,
  );
  const spans = pieces.map(
    ({ phase, begin, length, height }): IMassSpan => ({
      phase,
      begin,
      end: begin + length,
      height,
    }),
  );
  const missed: Float64Array = new Float64Array(wishes.length);
  const against: Int32Array[] = wishes.map((wish, index) => {
    const knot: number = findMassKnot(spans, wish.second);
    const [x, , z]: readonly number[] = states[knot]!;
    const last: IMassPiece = pieces[pieces.length - 1]!;
    const y: number = pieces[knot]?.height[0] ?? readPolynomial(last.height, last.length);
    const miss = missLevelWish(wish, { x: x!, y, z: z! }, tolerance);
    missed[index] = miss.missed;
    if (miss.missed <= tolerance) return new Int32Array();
    if (!miss.rises) return held;
    const reached = phases.flatMap(({ source, contacts }, phase) => {
      const [least, most]: readonly [number, number] = source.heights ?? [-Infinity, Infinity];
      const met: boolean = pieces.some((piece) => piece.phase === phase && [0, piece.length].some((
        at,
      ) => {
        const own: number = readPolynomial(piece.height, at);
        return own - least <= tolerance || most - own <= tolerance;
      }));
      return met ? contacts.map(({ relation }) => relation) : [];
    });
    return Int32Array.from(new Set([...held, ...reached]));
  });
  return {
    movement: { masses, missed, held: against, reserves, untested },
    findings: ended.findings,
  };
}

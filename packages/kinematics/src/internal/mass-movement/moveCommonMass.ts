import type { IAutoMovieResolvedMass, IAutoMovieStagingAnswer, IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";
import type { IMassReserves } from "./IMassReserves";
import type { IMassSize } from "./IMassSize";
import type { IMassSpan } from "./IMassSpan";
import type { IWrittenPiece } from "./IWrittenPiece";
import { boundMassPress } from "./boundMassPress";
import { checkEndTurning } from "./checkEndTurning";
import { derivePolynomial } from "./derivePolynomial";
import { enterMassFlight } from "./enterMassFlight";
import { findMassKnot } from "./findMassKnot";
import { jumpMassState } from "./jumpMassState";
import { listMassUntested } from "./listMassUntested";
import { measureMassReserves } from "./measureMassReserves";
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
 */
export function moveCommonMass(
  group: ILevelGroup,
  bodies: Int32Array,
  tolerance: number,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IMovement> {
  const { phases, start, repeats, wishes } = group;
  const size: IMassSize = sizeMassGroup(group);
  const heights: IAutoMovieStagingResult<readonly IMassSpan[]> = solveMassHeight(group, size, tolerance);
  if (!heights.success) return heights;
  const found: IAutoMovieStagingResult<IMassLevel> = solveMassLevel(group, heights.value, size, tolerance);
  if (!found.success) return found;
  const level: IMassLevel = found.value;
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
    if (!free) state = pieces[index - 1]?.bears === false && !enters ? state : states[index]!;
    else if (enters) state = (["x", "z"] as const).flatMap((axis) => {
      const { kept, place, speed } = jumpMassState(phases[phase]!, axis);
      return [kept * before.centre[axis] + place, kept * before.velocity[axis] + speed];
    });
    if (enters && !piece.bears)
      turning = enterMassFlight(group, pieces[index - 1], piece, turning, before, { x: state[0]!, y: height[0]!, z: state[2]! });
    const written: IAutoMovieStagingResult<IWrittenPiece> = writeMassPiece(group, bodies, level, index, state, piece.bears ? null : turning, size.length, tolerance);
    if (!written.success) return written;
    masses.push(...written.value.records);
    ({ state, turning } = written.value);
    free &&= !piece.bears;
    before = {
      centre: { x: state[0]!, y: readPolynomial(height, length), z: state[2]! },
      velocity: { x: state[1]!, y: readPolynomial(derivePolynomial(height), length), z: state[3]! },
    };
  }

  const ended: IAutoMovieStagingResult<readonly IAutoMovieStagingAnswer[]> = checkEndTurning(group, turning, size, tolerance);
  if (!ended.success) return ended;
  const untested: readonly IAutoMovieStagingAnswer[] = [...listMassUntested(group, level, size.length), ...ended.value];

  const whole = boundMassPress(group, pieces, false, tolerance);
  if (!whole.success) return whole;
  const { reserves, held }: IMassReserves = measureMassReserves(group, { ...level, bounds: whole.value }, tolerance);
  const spans = pieces.map(({ phase, begin, length, height }): IMassSpan => ({ phase, begin, end: begin + length, height }));
  const missed: Float64Array = new Float64Array(wishes.length);
  const against: Int32Array[] = wishes.map(({ second, place }, index) => {
    const knot: number = findMassKnot(spans, second);
    const [x, , z]: readonly number[] = states[knot]!;
    const last: IMassPiece = pieces[pieces.length - 1]!;
    const y: number = pieces[knot]?.height[0] ?? readPolynomial(last.height, last.length);
    const rise: number = place.y === null ? 0 : place.y - y;
    missed[index] = Math.hypot(place.x === null ? 0 : place.x - x!, rise, place.z === null ? 0 : place.z - z!);
    if (missed[index]! <= tolerance) return new Int32Array();
    if (Math.abs(rise) <= tolerance) return held;
    const reached = phases.flatMap(({ source, contacts }, phase) => {
      const [least, most]: readonly [number, number] = source.heights ?? [-Infinity, Infinity];
      const met: boolean = pieces.some((piece) => piece.phase === phase && [0, piece.length].some((at) => {
        const own: number = readPolynomial(piece.height, at);
        return own - least <= tolerance || most - own <= tolerance;
      }));
      return met ? contacts.map(({ relation }) => relation) : [];
    });
    return Int32Array.from(new Set([...held, ...reached]));
  });
  return { success: true, value: { masses, missed, held: against, reserves, untested } };
}

import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedMass, IAutoMovieStagingAnswer, IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";
import type { IMassReserves } from "./IMassReserves";
import type { IMassSize } from "./IMassSize";
import type { IMassSpan } from "./IMassSpan";
import type { IWrittenPiece } from "./IWrittenPiece";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { boundMassPress } from "./boundMassPress";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial } from "./derivePolynomial";
import { findMassKnot } from "./findMassKnot";
import { joinMassTurning } from "./joinMassTurning";
import { jumpMassState } from "./jumpMassState";
import { listMassUntested } from "./listMassUntested";
import { measureMassReserves } from "./measureMassReserves";
import { readMassGroup } from "./readMassGroup";
import { readPolynomial } from "./readPolynomial";
import { refuseMass } from "./refuseMass";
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
  { gravity, tolerance }: Pick<AutoMovieKinematicsMassMovement.IProps, "gravity" | "tolerance">,
  asked: AutoMovieKinematicsMassMovement.IGroup,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IMovement> {
  if (!asked.phases.length)
    return refuseMass(MASS_MOVEMENT, "missing", null, "At least one phase", "A group has no phase, so there is no time in which it could move.", "Give the group the phases of the stretch.");
  const read: IAutoMovieStagingResult<ILevelGroup> = readMassGroup(asked, gravity, tolerance);
  if (!read.success) return read;
  const group: ILevelGroup = read.value;
  const { phases, start, end, repeats, turn, wishes } = group;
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
    const { phase, height, begin, length } = piece;
    const enters: boolean = phase !== pieces[index - 1]?.phase;
    // Before the first contact everything follows from the start alone.
    if (!free) state = pieces[index - 1]?.bears === false && !enters ? state : states[index]!;
    else if (enters) state = (["x", "z"] as const).flatMap((axis) => {
      const { kept, place, speed } = jumpMassState(phases[phase]!, axis);
      return [kept * before.centre[axis] + place, kept * before.velocity[axis] + speed];
    });
    if (enters && !piece.bears) {
      const { inner } = phases[phase]!.source;
      const last: IMassPiece | undefined = pieces[index - 1];
      const earlier = last?.bears ? phases[last.phase]!.source.inner : null;
      const known: ILevelPolynomials | null = !last ? null : inner ? cutLevelCurve(inner, { begin, end: begin + length }, turn)
        : earlier ? cutLevelCurve(earlier, { begin: last.begin, end: last.begin + last.length }, turn) : null;
      const at: number = inner ? 0 : last?.length ?? 0;
      const told: Vector | null = !last ? start.turning
        : !last.bears ? turning
        : known && { x: readPolynomial(known.x, at), y: readPolynomial(known.y, at), z: readPolynomial(known.z, at) };
      // The momentum of the flight's own begin already contains what joins there.
      const contains: boolean = !!last && last.bears && !!inner;
      turning = told && (contains ? told : joinMassTurning(group, phases[phase]!, told, before, { x: state[0]!, y: height[0]!, z: state[2]! }));
    }
    const written: IAutoMovieStagingResult<IWrittenPiece> = writeMassPiece(group, asked.bodies, level, index, state, piece.bears ? null : turning, size.length, tolerance);
    if (!written.success) return written;
    masses.push(...written.value.records);
    ({ state, turning } = written.value);
    free &&= !piece.bears;
    before = {
      centre: { x: state[0]!, y: readPolynomial(height, length), z: state[2]! },
      velocity: { x: state[1]!, y: readPolynomial(derivePolynomial(height), length), z: state[3]! },
    };
  }

  const untested: IAutoMovieStagingAnswer[] = listMassUntested(group, level, size.length);
  if (end?.turning) {
    const { interval, phase, mass } = phases[phases.length - 1]!.source;
    const unit: number = mass * (size.length / size.time);
    if (!turning) untested.push({ interval: { start: interval.end, end: interval.end }, part: "turning", outcome: { type: "untested", missing: `The angular momentum at the end of phase ${phase}` }, worst: null });
    else if (V.distance(turning, end.turning) > tolerance * unit)
      return refuseMass(MASS_MOVEMENT, "missed", V.distance(turning, end.turning), "A flight that ends with the angular momentum that is asked", `The flight of phase ${phase} ends with an angular momentum that misses the asked one by ${V.distance(turning, end.turning)} kg m^2/s, and nothing in a flight can change it.`, "Ask for the angular momentum that the bodies have at the take-off.");
  }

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

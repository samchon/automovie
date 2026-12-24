import type { IAutoMovieResolvedMass, IAutoMovieStagingAnswer, IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { HeldCones } from "./HeldCones";
import type { IHeldCut } from "./IHeldCut";
import type { IHeldModel } from "./IHeldModel";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelHold } from "./ILevelHold";
import type { IMassReserves } from "./IMassReserves";
import type { IMassSize } from "./IMassSize";
import type { IMassSpan } from "./IMassSpan";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { checkEndTurning } from "./checkEndTurning";
import { cutHeldCells } from "./cutHeldCells";
import { findMassKnot } from "./findMassKnot";
import { layHeldPieces } from "./layHeldPieces";
import { layHeldUnknowns } from "./layHeldUnknowns";
import { listHeldRests } from "./listHeldRests";
import { listHeldUntested } from "./listHeldUntested";
import { measureHeldError } from "./measureHeldError";
import { measureHeldReserves } from "./measureHeldReserves";
import { prepareHeldCones } from "./prepareHeldCones";
import { readPolynomial } from "./readPolynomial";
import { refuseMass } from "./refuseMass";
import { sizeMassGroup } from "./sizeMassGroup";
import { solveHeldMasses } from "./solveHeldMasses";
import { solveMassHeight } from "./solveMassHeight";
import { writeHeldCell } from "./writeHeldCell";
import { writeHeldGroup } from "./writeHeldGroup";

/** Longest piece in the time constant of the movement. */
const PIECE: number = 1 / 2;

/** Part of the last miss that a finer cut may leave at most. A cut in halves leaves a quarter of a smooth one. */
const FALLS: number = 1 / 2;

/**
 * Move groups by the whole force and the whole moment of everything that bears them.
 *
 * The heights are found first, one group after the other. Then one program finds the level
 * movement of all groups together with the forces of the holds. No height is divided by, so
 * contacts beside the mass, on both sides of it or on several levels are ordinary.
 *
 * Where the control numbers cannot prove the time between them, the miss is measured, and
 * the pieces are cut finer until it is below the tolerance.
 *
 * @param bodies Numbers of the bodies of each group.
 */
export function moveHeldMasses(
  groups: readonly ILevelGroup[],
  bodies: readonly Int32Array[],
  tolerance: number,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IMovement[]> {
  const sizes: readonly IMassSize[] = groups.map(sizeMassGroup);
  const size: IMassSize = sizes.reduce((best, one) => (one.length > best.length ? one : best));
  const heights: (readonly IMassSpan[])[] = [];
  for (const [index, group] of groups.entries()) {
    const own: IAutoMovieStagingResult<readonly IMassSpan[]> = solveMassHeight(group, sizes[index]!, tolerance, true);
    if (!own.success) return own;
    heights.push(own.value);
  }
  const rests: readonly boolean[] = listHeldRests(groups, size);
  const shares = ({ number }: ILevelHold): boolean =>
    groups.filter(({ phases }, group) => rests[group] && phases[phases.length - 1]!.holds.some((hold) => hold.number === number)).length > 1;

  let [finer, missed]: [number, number] = [1, Infinity];
  for (;;) {
    const cuts: readonly (readonly IHeldCut[])[] = cutHeldCells(groups, heights, rests, PIECE * size.time, finer);
    const model: IHeldModel = layHeldUnknowns(groups, groups.map((group, index) => layHeldPieces(group, cuts[index]!, shares, size.length, tolerance)), size);
    const solved: IAutoMovieStagingResult<readonly number[]> = solveHeldMasses(model, tolerance);
    if (!solved.success) return solved;
    const cones: HeldCones = prepareHeldCones(model, false);
    const miss: number = measureHeldError(model, cones, solved.value);
    if (miss <= tolerance) return writeHeldMasses(model, cones, solved.value, bodies, rests, tolerance);
    if (miss === Infinity || miss > FALLS * missed)
      return refuseMass(MASS_MOVEMENT, "undecided", miss, `A movement that the contacts can give at every second within ${tolerance} m`, `Between its knots the movement misses what bears it by ${miss} m, and finer pieces do not bring it nearer.`, "Let the contacts and the holds move more slowly, or allow a greater error.");
    missed = miss;
    finer *= Math.max(2, Math.ceil(Math.sqrt(miss / tolerance)));
  }
}

/** Write the answer of every group. */
function writeHeldMasses(
  model: IHeldModel,
  cones: HeldCones,
  values: readonly number[],
  bodies: readonly Int32Array[],
  rests: readonly boolean[],
  tolerance: number,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IMovement[]> {
  const { groups, size } = model;
  const cells: IAutoMovieResolvedMass[][][] = groups.map(({ pieces }) => pieces.map(() => []));
  for (const cell of new Set(groups.flatMap(({ pieces }) => pieces.filter(({ rest }) => !rest).map((piece) => piece.cell))))
    for (const [group, records] of writeHeldCell(model, cones, values, cell, bodies, tolerance).entries())
      if (records.length) cells[group]![groups[group]!.pieces.findIndex((piece) => piece.cell === cell)] = [...records];

  const movements: AutoMovieKinematicsMassMovement.IMovement[] = [];
  for (const [number, { level, pieces, knots }] of groups.entries()) {
    const written: IAutoMovieStagingResult<{ readonly masses: readonly IAutoMovieResolvedMass[]; readonly turning: Vector | null }> =
      writeHeldGroup(model, number, values, cells[number]!, bodies[number]!, tolerance);
    if (!written.success) return written;
    const ended: IAutoMovieStagingResult<readonly IAutoMovieStagingAnswer[]> = checkEndTurning(level, written.value.turning, size, tolerance);
    if (!ended.success) return ended;
    const measured: IAutoMovieStagingResult<IMassReserves> = measureHeldReserves(model, number, values, tolerance);
    if (!measured.success) return measured;
    const { reserves, held }: IMassReserves = measured.value;

    const real = pieces.filter(({ rest }) => !rest);
    const missed: Float64Array = new Float64Array(level.wishes.length);
    const against: Int32Array[] = level.wishes.map(({ second, place }, index) => {
      const knot: number = findMassKnot(real, second);
      const { height, begin, end, phase } = real[Math.min(knot, real.length - 1)]!;
      const [x, z]: readonly [number, number] = [values[knots[knot]!]!, values[knots[knot]! + 2]!];
      const y: number = readPolynomial(height, knot < real.length ? 0 : end - begin);
      const rise: number = place.y === null ? 0 : place.y - y;
      missed[index] = Math.hypot(place.x === null ? 0 : place.x - x, rise, place.z === null ? 0 : place.z - z);
      if (missed[index]! <= tolerance) return new Int32Array();
      if (held.length && Math.abs(rise) <= tolerance) return held;
      // A height, and a place without a border, is held by all that bears the mass at that second.
      const { contacts, holds } = level.phases[phase]!;
      return Int32Array.from(new Set([...held, ...[...contacts, ...holds].map(({ relation }) => relation)]));
    });
    movements.push({
      masses: written.value.masses, missed, held: against, reserves,
      untested: [...listHeldUntested(model, number, cones, rests[number]!), ...ended.value],
    });
  }
  return { success: true, value: movements };
}

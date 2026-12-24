import type { IAutoMovieResolvedMass } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { HeldCones } from "./HeldCones";
import type { IHeldAnswer } from "./IHeldAnswer";
import type { IHeldCut } from "./IHeldCut";
import type { IHeldModel } from "./IHeldModel";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelHold } from "./ILevelHold";
import type { IMassSize } from "./IMassSize";
import type { IMassSpan } from "./IMassSpan";
import type { IMovedMass } from "./IMovedMass";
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
import { sizeMassGroup } from "./sizeMassGroup";
import { solveHeldMasses } from "./solveHeldMasses";
import { solveMassHeight } from "./solveMassHeight";
import { tellMass } from "./tellMass";
import { writeHeldCell } from "./writeHeldCell";
import { writeHeldGroup } from "./writeHeldGroup";

/** Longest piece in the time constant of the movement. */
const PIECE: number = 1 / 2;

/** Part of the last miss that a finer cut may leave at most. A cut in halves leaves a quarter of a smooth one. */
const FALLS: number = 1 / 2;

/** Part of the tolerance by which a movement may pass what bounds it before that is told. */
const NEAR: number = 1 / 100;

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
 * Every group gets a movement. What it passes, and what of it is not proven, is told. The
 * findings of all stand with the first one.
 *
 * @param bodies Numbers of the bodies of each group.
 */
export function moveHeldMasses(
  groups: readonly ILevelGroup[],
  bodies: readonly Int32Array[],
  tolerance: number,
): readonly IMovedMass[] {
  const sizes: readonly IMassSize[] = groups.map(sizeMassGroup);
  const size: IMassSize = sizes.reduce((best, one) => (one.length > best.length ? one : best));
  const near: number = NEAR * tolerance;
  const findings: StagedFinding[] = [];
  const heights: (readonly IMassSpan[])[] = groups.map((group, index) => {
    const own = solveMassHeight(group, sizes[index]!, tolerance, near, true);
    findings.push(...own.findings);
    return own.spans;
  });
  const rests: readonly boolean[] = listHeldRests(groups, size);
  const shares = ({ number }: ILevelHold): boolean =>
    groups.filter(({ phases }, group) => rests[group] && phases[phases.length - 1]!.holds.some((hold) => hold.number === number)).length > 1;

  let [finer, missed]: [number, number] = [1, Infinity];
  for (;;) {
    const cuts: readonly (readonly IHeldCut[])[] = cutHeldCells(groups, heights, rests, PIECE * size.time, finer);
    const model: IHeldModel = layHeldUnknowns(groups, groups.map((group, index) => layHeldPieces(group, cuts[index]!, shares, size.length, tolerance)), size);
    const solved: IHeldAnswer = solveHeldMasses(model, tolerance, near);
    const cones: HeldCones = prepareHeldCones(model, false);
    const miss: number = measureHeldError(model, cones, solved.values);
    const isProven: boolean = miss <= tolerance + solved.reach;
    if (!isProven && miss <= FALLS * missed && miss < Infinity) {
      missed = miss;
      finer *= Math.max(2, Math.ceil(Math.sqrt(miss / tolerance)));
      continue;
    }
    findings.push(...solved.findings);
    if (!isProven)
      findings.push(tellMass(
        "undecided", miss < Infinity ? miss : null, `A movement that the contacts can give at every second within ${tolerance} m`,
        `Between its knots ${miss < Infinity ? `the movement misses what bears it by ${miss} m, and finer pieces do not bring it nearer.` : "it could not be told whether the contacts can give the movement."}`,
        "Let the contacts and the holds move more slowly, or allow a greater error.",
      ));
    const reach: number = isProven || miss === Infinity ? solved.reach : miss;
    return writeHeldMasses(model, cones, solved.values, bodies, rests, tolerance, reach, !isProven || solved.reach > 0, findings);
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
  reach: number,
  beyond: boolean,
  findings: readonly StagedFinding[],
): readonly IMovedMass[] {
  const { groups, size } = model;
  const cells: IAutoMovieResolvedMass[][][] = groups.map(({ pieces }) => pieces.map(() => []));
  for (const cell of new Set(groups.flatMap(({ pieces }) => pieces.filter(({ rest }) => !rest).map((piece) => piece.cell))))
    for (const [group, records] of writeHeldCell(model, cones, values, cell, bodies, tolerance, beyond).entries())
      if (records.length) cells[group]![groups[group]!.pieces.findIndex((piece) => piece.cell === cell)] = [...records];

  return groups.map(({ level, pieces, knots }, number): IMovedMass => {
    const { masses, turning } = writeHeldGroup(model, number, values, cells[number]!, bodies[number]!, tolerance);
    const ended = checkEndTurning(level, turning, size, tolerance);
    const measured = measureHeldReserves(model, number, values, tolerance, reach);
    const { reserves, held } = measured;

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
    return {
      movement: { masses, missed, held: against, reserves, untested: [...listHeldUntested(model, number, cones, rests[number]!), ...ended.untested] },
      findings: [...(number ? [] : findings), ...ended.findings, ...measured.findings],
    };
  });
}

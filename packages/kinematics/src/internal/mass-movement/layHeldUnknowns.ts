import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSize } from "./IMassSize";
import { isLimitedContact } from "./isLimitedContact";

/**
 * Give every unknown number of a joint movement its place.
 *
 * A number that is the same on both sides of a cut is one unknown: the acceleration where
 * the force goes on and nothing joins, and the forces of a hold and of a limited contact. Where a
 * contact begins or ends to slide all of them jump.
 */
export function layHeldUnknowns(
  levels: readonly ILevelGroup[],
  pieces: readonly (readonly IHeldPiece[])[],
  size: IMassSize,
): IHeldModel {
  const [speed, fall]: readonly [number, number] = [
    size.length / size.time,
    size.length / (size.time * size.time),
  ];
  const heaviest: readonly number[] = levels.map(({ phases }) =>
    Math.max(...phases.map(({ source }) => source.mass)),
  );
  const mass: number = heaviest.reduce((sum, one) => sum + one, 0);
  const degree: number = levels.some(({ phases }) =>
    phases.some(({ source }) => source.applied.length),
  )
    ? DRIVEN
    : PLAIN;
  const units: number[] = [];
  const vector = (unit: number): number => units.push(unit, unit, unit) - 3;

  const groups: readonly IHeldModel.IGroup[] = levels.map((level, group) => {
    const own: readonly IHeldPiece[] = pieces[group]!;
    const force: number = heaviest[group]! * fall;
    const knots: readonly number[] = Array.from(
      { length: own.length + 1 },
      () => units.push(size.length, speed, size.length, speed) - 4,
    );
    const pushes: (readonly [number, number, number, number] | null)[] = [];
    const limited: IHeldModel.IContact[] = [];
    for (const [index, piece] of own.entries()) {
      const { contacts, joins } = level.phases[piece.phase]!;
      const last: readonly [number, number, number, number] | null | undefined = pushes[index - 1];
      const { inside, joined, slips } = piece.sides[0];
      const goes: boolean = !!last && joined && !slips && (inside || !joins.length);
      const next = (): number => units.push(fall) - 1;
      pushes.push(
        piece.bears
          ? [goes ? last![1] : next(), next(), goes ? last![3] : next(), next()]
          : null,
      );
      for (const [contact, one] of contacts.entries()) {
        if (!isLimitedContact(one)) continue;
        const before: IHeldModel.IContact | undefined = inside && !slips
          ? limited.find(
              (other) => other.piece === index - 1 && other.contact === contact,
            )
          : undefined;
        const lay = (
          last: readonly (readonly number[])[] | null | undefined,
          take: () => number,
        ): readonly (readonly number[])[] =>
          one.corners.map((_, corner) =>
            Array.from(
              { length: degree + 1 },
              (__, control) => (control === 0 && last
                ? last[corner]![degree]!
                : take()),
            ),
          );
        limited.push({
          piece: index,
          contact,
          corners: lay(before?.corners, () => vector(force)),
          parts: one.normal && one.pull && one.pull < Infinity && one.corners.length > 1
            ? lay(before?.parts, () => units.push(1) - 1)
            : null,
        });
      }
    }
    return { level, force, pieces: own, knots, pushes, limited };
  });

  const holds: IHeldModel.IForce[] = [];
  for (const { pieces: own } of groups) for (
    const [index, piece] of
    own.entries()
  ) for (
    const { number, most, turns, fades } of
    piece.holds
  ) {
    const ends: readonly [boolean, boolean] = [
      fades[0] && !piece.sides[0].inside,
      fades[1] && !piece.sides[1].inside,
    ];
    const known: number = holds.findIndex(
      (hold) => hold.number === number && hold.cell === piece.cell,
    );
    if (known >= 0) {
      const { fades: told, ...hold } = holds[known]!;
      holds[known] =
        { ...hold, fades: [told[0] || ends[0], told[1] || ends[1]] };
      continue;
    }
    const jumps: boolean = groups.some(({ pieces: all }) =>
      all.some(
        ({ cell, holds: held, sides: [begin] }) => cell === piece.cell && begin.slips && held.some((
          one,
        ) => one.number === number),
      ),
    );
    const before: IHeldModel.IForce | undefined = index && !jumps
      ? holds.find(
          (hold) => hold.number === number && hold.cell === piece.cell - 1,
        )
      : undefined;
    const lay = (
      unit: number,
      last: readonly number[] | null | undefined,
    ): readonly number[] =>
      Array.from({ length: degree + 1 }, (_, control) => (control === 0 && last
        ? last[degree]!
        : vector(unit)));
    holds.push({
      number,
      most,
      cell: piece.cell,
      fades: ends,
      force: lay(mass * fall, before?.force),
      moment: turns ? lay(mass * fall * size.length, before?.moment) : null,
    });
  }
  return { groups, size, degree, mass, units, holds };
}

/** Degree of the moment of a cubic way under its own weight. */
const PLAIN: number = 4;

/** Degree of the moment of a cubic force on a cubic way. */
const DRIVEN: number = 6;

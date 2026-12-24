import type { IHeldControl } from "./IHeldControl";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelContact } from "./ILevelContact";
import type { IMassRow } from "./IMassRow";
import { readContactForces } from "./readContactForces";
import { stateWrenchRow } from "./stateWrenchRow";
import { widenMassRows } from "./widenMassRows";

/**
 * Bound what the contacts have to give by what they can.
 *
 * What only a hold gives is 0 for the contacts at every control number. What nothing gives
 * at all, such as a moment about the one point that bears, is asked at both ends of a piece
 * alone, because no cubic keeps it everywhere. The planes stand where they were passed. A
 * control number that two pieces share is stated once.
 *
 * @param laid Planes of each control.
 * @param reach Metres by which the contacts may reach farther than they do, 0 where they bear.
 */
export function stateBearingRows(
  { groups, degree, size: { length } }: IHeldModel,
  controls: readonly IHeldControl[],
  laid: readonly ReadonlySet<readonly number[]>[],
  reach: number,
): readonly IMassRow[] {
  const firsts: readonly number[] = groups.map((_, group) =>
    groups.slice(0, group).reduce((sum, { pieces }) => sum + pieces.length, 0),
  );
  const rows: readonly IMassRow[] = controls.flatMap((
    one,
    index,
  ): readonly IMassRow[] => {
    const { group, piece, control, cone, upward }: IHeldControl = one;
    const own: IHeldModel.IGroup = groups[group]!;
    const { phase, sides, begin, end }: IHeldPiece = own.pieces[piece]!;
    if (!cone || (control === 0 && sides[0].inside && !sides[0].slips))
      return [];
    const number: number = firsts[group]! + piece;
    const row = (direction: readonly number[], equal: boolean): IMassRow => stateWrenchRow(one, direction, cone.rest, equal, length, number);
    const rows: IMassRow[] = [
      ...cone.equal.map((direction) => row(direction, true)),
      ...(control === 0 || control === degree ? cone.ends.map((direction) => row(direction, true)) : []),
      ...[...laid[index]!].map((direction) => row(direction, false)),
    ];

    // A share speaks of the time between the changes of the contacts.
    const side: IHeldPiece.ISide | null = control === 0 ? sides[0] : control === degree ? sides[1] : null;
    if (side && side.joined && !side.inside) return rows;
    for (const { piece: which, contact, corners } of own.limited) {
      if (which !== piece) continue;
      const known: ILevelContact = own.level.phases[phase]!.contacts[contact]!;
      const { share } = known.load ? readContactForces(known, { begin, end }, (control * (end - begin)) / degree) : known;
      if (share === null) continue;
      rows.push({
        on: [...corners.map((controls) => [controls[control]! + 1, 1 / own.force] as const), ...upward.on.map((
          [unknown, factor],
        ) => [unknown, -share * factor] as const)],
        lower: share * upward.fixed, upper: share * upward.fixed, unit: 1,
      });
    }
    return rows;
  });
  return reach > 0 ? widenMassRows(rows, "region", reach) : rows;
}

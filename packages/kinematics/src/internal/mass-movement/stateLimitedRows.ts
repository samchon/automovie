import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelContact } from "./ILevelContact";
import type { IMassRow } from "./IMassRow";
import { controlPolynomial } from "./controlPolynomial";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { placeHeldBearers } from "./placeHeldBearers";
import { stateContactRows } from "./stateContactRows";

/**
 * Bound the forces of the contacts whose size is limited or stated.
 *
 * Where such a contact does not bear at a change its forces are 0, and a stated force speaks
 * of the time between the changes. A number that changes enters by its own control numbers.
 */
export function stateLimitedRows(
  { groups, degree }: Pick<IHeldModel, "groups" | "degree">,
): readonly IMassRow[] {
  const rows: IMassRow[] = [];
  for (const group of groups) for (
    const { piece: index, contact, corners, parts } of
    group.limited
  ) {
    const piece: IHeldPiece = group.pieces[index]!;
    const h: number = piece.end - piece.begin;
    for (
      let control: number = piece.sides[0].inside && !piece.sides[0].slips
        ? 1
        : 0;
      control <= degree;
      ++control
    ) {
      const side: IHeldPiece.ISide | null = control === 0
        ? piece.sides[0]
        : control === degree
          ? piece.sides[1]
          : null;
      const firsts: readonly number[] = corners.map(
        (controls) => controls[control]!,
      );
      const pulls: readonly number[] | null = parts &&
        parts.map((controls) => controls[control]!);
      if (side && !side.contacts.includes(contact)) {
        for (const first of firsts)
          for (const axis of [0, 1, 2])
          rows.push({ on: [[first + axis, 1]], lower: 0, upper: 0, unit: group.force });
        for (const pull of pulls ??
          [])
          rows.push({ on: [[pull, 1]], lower: 0, upper: 0, unit: 1 });
        continue;
      }
      const placed: ILevelContact = placeHeldBearers(
        group,
        piece,
        (control * h) / degree,
        false,
      ).contacts[contact]!;
      const { load, passed, passes, force } = placed;
      const read = (curve: IAutoMovieStagedCurve): number => controlPolynomial(
        cutCurveNumbers(curve, piece)[0]!,
        h,
        degree,
      )[control]!;
      const asked: ILevelContact = {
        ...placed,
        force: load && force !== null ? read(load) : force,
        ...(passed && passes ? { passes: { ...passes, ...(passed.least ? { least: read(passed.least) } : {}), ...(passed.most ? { most: read(passed.most) } : {}) } } : {}),
      };
      rows.push(
        ...stateContactRows(asked, firsts, pulls, group.force, !(side && side.joined && !side.inside)),
      );
    }
  }
  return rows;
}

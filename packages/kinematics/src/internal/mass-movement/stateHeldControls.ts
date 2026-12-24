import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { HeldCones } from "./HeldCones";
import type { IHeldControl } from "./IHeldControl";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import { controlPolynomial } from "./controlPolynomial";
import { listPieceUnknowns } from "./listPieceUnknowns";
import { placeHeldBearers } from "./placeHeldBearers";
import { stateWrenchForms } from "./stateWrenchForms";

const AXES = ["x", "y", "z"] as const;

/** Order of the moments in a wrench. */
const MOMENTS: readonly number[] = [0, 2, 1];

/**
 * State what the contacts of every piece have to give at each of its control numbers.
 *
 * It is what everything together gives, less the forces that are unknown numbers of their
 * own. What contacts can give is convex and a polynomial never leaves the hull of its
 * control numbers. So where all of them can be given, every second between can.
 *
 * @param values The last answer.
 * @param free Whether the moment about the upright line is left open.
 */
export function stateHeldControls(
  model: IHeldModel,
  cones: HeldCones,
  values: readonly number[],
  free: boolean,
): readonly IHeldControl[] {
  const { groups, holds, degree, size: { length } } = model;
  return groups.flatMap((group, number) => group.pieces.flatMap((
    piece: IHeldPiece,
    index,
  ): readonly IHeldControl[] => {
    if (!piece.bears) return [];
    const unknowns: readonly number[] = listPieceUnknowns(group, index);
    const { force, moment } = stateWrenchForms(group.level, piece, piece.about, unknowns.map((
      unknown,
    ) => values[unknown]!));
    const h: number = piece.end - piece.begin;
    const told = [...force, ...MOMENTS.map((row) => moment[row]!)].map((form) => form.map((
      one,
    ) => controlPolynomial(one, h, degree)));
    const own: readonly IHeldModel.IContact[] = group.limited.filter((one) => one.piece === index);

    return Array.from({ length: degree + 1 }, (_, control): IHeldControl => {
      const at: number = (control * h) / degree;
      const { about, contacts, holds: places } = placeHeldBearers(group, piece, at, false);
      const parts: { on: (readonly [number, number])[]; fixed: number }[] = told.map((
        form,
        row,
      ) => {
        const unit: number = row < 3 ? group.force : group.force * length;
        return {
          on: unknowns.flatMap((unknown, one) => (form[one]![control] === 0 ? [] : [[unknown, form[one]![control]! / unit] as const])),
          fixed: form[8]![control]! / unit,
        };
      });
      /** Take a force that is unknown out of what the contacts give. */
      const take = (first: number, arm: Vector, factor: number): void => {
        for (const [axis, name] of AXES.entries()) {
          parts[axis]!.on.push([first + axis, -factor / group.force]);
          const turned: Vector = V.cross(arm, { x: 0, y: 0, z: 0, [name]: 1 });
          for (const [row, other] of MOMENTS.entries())
            if (turned[AXES[other]!] !== 0)
              parts[3 + row]!.on.push([first + axis, (-factor * turned[AXES[other]!]) / (group.force * length)]);
        }
      };
      for (const [hold, { number: which, side }] of piece.holds.entries()) {
        const found: IHeldModel.IForce = holds.find((one) => one.number === which && one.cell === piece.cell)!;
        take(found.force[control]!, places[hold]!, side);
        if (found.moment)
          for (const [row, axis] of MOMENTS.entries())
          parts[3 + row]!.on.push([found.moment[control]! + axis, -side / (group.force * length)]);
      }
      const upward: IHeldControl.ISum = { on: [...parts[1]!.on], fixed: parts[1]!.fixed };
      for (const { contact, corners } of own) for (
        const [corner, controls] of
        corners.entries()
      )
        take(controls[control]!, V.subtract(contacts[contact]!.corners[corner]!, about), 1);

      const side: IHeldPiece.ISide | null = control === 0 ? piece.sides[0] : control === degree ? piece.sides[1] : null;
      return { group: number, piece: index, control, parts, upward, cone: side?.free ? null : cones(number, index, side, at, free) };
    });
  }));
}

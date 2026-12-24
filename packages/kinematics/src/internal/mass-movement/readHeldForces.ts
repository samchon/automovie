import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IHeldForces } from "./IHeldForces";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { IWrenchForm } from "./IWrenchForm";
import { listPieceUnknowns } from "./listPieceUnknowns";
import { placeHeldBearers } from "./placeHeldBearers";
import { readControls } from "./readControls";
import { readPolynomial } from "./readPolynomial";
import { stateWrenchForms } from "./stateWrenchForms";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Prepare the forces of everything that bears a piece from an answer.
 *
 * They follow from the balance at the asked second itself, with every product and every
 * place as it is, and not from the control numbers of the program.
 *
 * @returns Reads them at seconds since the begin of the piece.
 */
export function readHeldForces(
  { groups, holds }: IHeldModel,
  number: number,
  index: number,
  values: readonly number[],
): (
  at: number,
) => IHeldForces {
  const group: IHeldModel.IGroup = groups[number]!;
  const piece: IHeldPiece = group.pieces[index]!;
  const h: number = piece.end - piece.begin;
  const own: readonly number[] = listPieceUnknowns(group, index).map(
    (unknown) => values[unknown]!,
  );
  const { force: pushes, moment: turns } = stateWrenchForms(
    group.level,
    piece,
    piece.about,
    own,
  );
  const [x0, vx, ax, bx, z0, vz, az, bz]: readonly number[] = own;
  const level = (
    place: number,
    speed: number,
    first: number,
    last: number,
    at: number,
  ): number =>
    readPolynomial([place, speed, first / 2, (last - first) / (6 * h)], at);

  return (at) => {
    const sum = (forms: readonly IWrenchForm[]): Vector => {
      const [x, y, z] = forms.map((form) =>
        own.reduce(
          (total, one, unknown) => total + one * readPolynomial(form[unknown]!, at),
          readPolynomial(form[8]!, at),
        ),
      );
      return { x: x!, y: y!, z: z! };
    };
    const read = (firsts: readonly number[]): Vector => {
      const [x, y, z] = [0, 1, 2].map((axis) =>
        readControls(
          firsts.map((first) => values[first + axis]!),
          at / h,
        ),
      );
      return { x: x!, y: y!, z: z! };
    };
    const { about, contacts, holds: arms } = placeHeldBearers(
      group,
      piece,
      at,
      false,
    );
    let [force, moment]: [Vector, Vector] = [sum(pushes), sum(turns)];
    const held: IHeldForces["holds"] = piece.holds.map((hold, order) => {
      const found: IHeldModel.IForce = holds.find((one) => one.number === hold.number && one.cell === piece.cell)!;
      const pushed: Vector = V.scale(read(found.force), hold.side);
      const turned: Vector | null = found.moment && V.scale(read(found.moment), hold.side);
      force = V.subtract(force, pushed);
      moment = V.subtract(moment, V.add(V.cross(arms[order]!, pushed), turned ?? NONE));
      return {
        hold,
        place: V.add(about, arms[order]!),
        force: pushed,
        moment: turned,
      };
    });

    let open: IHeldForces["open"] = { force, moment };
    const limited: IHeldForces["limited"] = group.limited.filter((one) => one.piece === index).map(
      ({ contact, corners }) => ({
        contact,
        corners: corners.map((controls, corner) => {
          const pushed: Vector = read(controls);
          const arm: Vector = V.subtract(
            contacts[contact]!.corners[corner]!,
            about,
          );
          open = { force: V.subtract(open.force, pushed), moment: V.subtract(open.moment, V.cross(arm, pushed)) };
          return pushed;
        }),
      }),
    );
    return {
      about,
      contacts,
      force,
      moment,
      limited,
      open,
      holds: held,
      centre: {
        x: level(x0!, vx!, ax!, bx!, at),
        y: readPolynomial(piece.height, at),
        z: level(z0!, vz!, az!, bz!, at),
      },
    };
  };
}

import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";

import type { HeldCones } from "./HeldCones";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { IWrenchBearer } from "./IWrenchBearer";
import type { IWrenchCone } from "./IWrenchCone";
import { isLimitedContact } from "./isLimitedContact";
import { listContactPushes } from "./listContactPushes";
import { placeHeldBearers } from "./placeHeldBearers";
import { prepareWrenchCone } from "./prepareWrenchCone";

/**
 * Prepare what contacts can give, once for each set of contacts that stay as they are.
 *
 * The planes that a pass has found are kept with it, so every piece with the same contacts
 * knows them at once.
 *
 * @param habit Whether a contact is only the part that is pressed by habit, if it has one.
 */
export function prepareHeldCones(
  { groups, size }: IHeldModel,
  habit: boolean,
): HeldCones {
  const cones: Map<string, IWrenchCone> = new Map();
  return (group, index, side, at, free) => {
    const own: IHeldModel.IGroup = groups[group]!;
    const piece: IHeldPiece = own.pieces[index]!;
    const bearing: readonly number[] = side
      ? side.contacts
      : own.level.phases[piece.phase]!.contacts.map((_, contact) => contact);
    const name: string = [group, piece.phase, bearing.join("+"), piece.holds.map((
      { number },
    ) => number).join("+"), piece.moving ? `${index}:${at}` : ""].join(
      "/",
    );
    const key: string = `${free}/${name}`;
    const known: IWrenchCone | undefined = cones.get(key);
    if (known) return known;

    const { about, contacts, holds } = placeHeldBearers(own, piece, at, habit);
    const placed = bearing.map((contact) => contacts[contact]!);
    const others: readonly IWrenchBearer[] = [
      ...holds.map((arm, hold) => ({ arm, pushes: listContactPushes({ normal: null, friction: null, pull: null }), turns: piece.holds[hold]!.turns })),
      ...placed.filter(isLimitedContact).flatMap((contact) => contact.corners.map((
        corner,
      ) =>
        ({ arm: V.subtract(corner, about), pushes: listContactPushes(contact), turns: false }))),
    ];
    const cone: IWrenchCone = prepareWrenchCone(
      placed.filter((contact) => !isLimitedContact(contact)),
      others,
      about,
      size.length,
      own.force,
      free,
    );
    // What bounds the wider cone bounds this one too.
    if (!free) cone.planes.push(...(cones.get(`true/${name}`)?.planes ?? []));
    cones.set(key, cone);
    return cone;
  };
}

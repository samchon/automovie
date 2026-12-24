import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelContact } from "./ILevelContact";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelHold } from "./ILevelHold";
import type { IMassSize } from "./IMassSize";
import { cutLevelCurve } from "./cutLevelCurve";
import { isLimitedContact } from "./isLimitedContact";
import { listContactPushes } from "./listContactPushes";
import { placeMassContacts } from "./placeMassContacts";
import { prepareWrenchCone } from "./prepareWrenchCone";
import { readPolynomial } from "./readPolynomial";

/**
 * Tell which groups have to be able to come to rest behind their free end.
 *
 * One that swings on a point or a line cannot be stopped by what bears it, so nothing is
 * asked of it. A hold bears on behind the end only between two groups that both come to
 * rest. Contacts hold there, also those that slid up to it.
 */
export function listHeldRests(
  groups: readonly ILevelGroup[],
  { length }: IMassSize,
): readonly boolean[] {
  const rests: boolean[] = groups.map(
    ({ phases, end, repeats }) => !end && !repeats && phases[phases.length - 1]!.bears,
  );
  const last = (group: number): readonly ILevelHold[] => {
    const { phases } = groups[group]!;
    return phases[phases.length -
    1]!.holds;
  };
  const shares = ({ number }: ILevelHold): boolean => rests.filter((
    one,
    group,
  ) => one && last(group).some((
    hold,
  ) => hold.number === number)).length >
    1;

  for (let changed: boolean = true; changed; ) {
    changed = false;
    for (const [index, group] of groups.entries()) {
      if (!rests[index]) continue;
      const phase: number = group.phases.length - 1;
      const { interval } = group.phases[phase]!.source;
      const contacts: readonly ILevelContact[] = placeMassContacts(group, { phase, begin: interval.end, length: 0 }, 0, false).map(
        ({ slides: _, ...contact }) => contact,
      );
      const places: readonly (readonly [place: Vector, turns: boolean])[] = last(index).filter(shares).map(
        ({ at, turns }) => {
          const { x, y, z } = cutLevelCurve(
            at,
            { begin: interval.end, end: interval.end },
            group.turn,
            group.set,
          );
          return [
            {
              x: readPolynomial(x, 0),
              y: readPolynomial(y, 0),
              z: readPolynomial(z, 0),
            },
            turns,
          ];
        },
      );
      const corners: readonly Vector[] = contacts.flatMap(
        (contact) => contact.corners,
      );
      const about: Vector = corners.length
        ? V.mean(corners)
        : places.length
          ? V.mean(places.map(([place]) => place))
          : { x: 0, y: 0, z: 0 };
      const { ends } = prepareWrenchCone(contacts.filter((contact) => !isLimitedContact(contact)), [
        ...places.map(([place, turns]) => ({ arm: V.subtract(place, about), pushes: listContactPushes({ normal: null, friction: null, pull: null }), turns })),
        ...contacts.filter(isLimitedContact).flatMap((contact) => contact.corners.map((
          corner,
        ) => ({ arm: V.subtract(corner, about), pushes: listContactPushes(contact), turns: false }))),
      ], about, length, 1, true);
      if (ends.length) {
        rests[index] = false;
        changed = true;
      }
    }
  }
  return rests;
}

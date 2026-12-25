import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import type { ISharedContact } from "./ISharedContact";
import { boundLoadPlaces } from "./boundLoadPlaces";

/** Rounding of a sum of a few parts. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Outline where contacts on one plane can bear the whole load by parallel forces.
 *
 * Without a limit it is the hull of all corners. With limits the load goes as far as
 * possible along a direction when each contact bears its least part, and what is left
 * goes to the contact that reaches farthest, up to its greatest part, then to the
 * next one. So the farthest place is known without a search. The outline begins with
 * four directions and looks along the direction of each side it has, until no side is
 * passed. The region has finitely many corners, so that ends with the exact region.
 *
 * @param near Distance below which two places are one, metres.
 */
export function outlineSharedLoad(
  contacts: readonly ISharedContact[],
  near: number,
): ILoadRegion {
  if (contacts.some(({ least, most }) => least > most + ROUNDING))
    return { bears: false, sides: [], corners: [] };
  if (contacts.every(({ least, most }) => least === 0 && most >= 1))
    return boundLoadPlaces(contacts.flatMap(({ corners }, index) =>
      corners.map(({ x, z }) => ({ x, z, bearers: [index] }))), near);
  const open: number = 1 - contacts.reduce((sum, { least }) => sum + least, 0);
  if (
    open < -ROUNDING ||
    contacts.reduce((sum, { most }) => sum + most, 0) < 1 - ROUNDING
  )
    return { bears: false, sides: [], corners: [] };

  function reach(x: number, z: number): ILoadPlace {
    let left: number = Math.max(0, open);
    const place: { x: number; z: number; bearers: number[] } = {
      x: 0,
      z: 0,
      bearers: [],
    };
    const ways = contacts.map(({ corners, least, most }, index) => {
      const corner = corners.reduce((best, one) => (x * one.x + z * one.z > x * best.x + z * best.z ? one : best));
      return { index, corner, least, most, far: x * corner.x + z * corner.z };
    }).sort((a, b) => b.far - a.far || a.index - b.index);
    for (const { index, corner, least, most } of ways) {
      const more: number = Math.min(left, most - least);
      left -= more;
      place.x += (least + more) * corner.x;
      place.z += (least + more) * corner.z;
      if (least + more > 0) place.bearers.push(index);
    }
    return place;
  }

  const places: ILoadPlace[] = [
    reach(1, 0),
    reach(0, 1),
    reach(-1, 0),
    reach(0, -1),
  ];
  for (;;) {
    const region: ILoadRegion = boundLoadPlaces(places, near);
    const farther: ILoadPlace[] = region.sides.flatMap(({ x, z, most }) => {
      const place: ILoadPlace = reach(x, z);
      return x * place.x + z * place.z - most > near ? [place] : [];
    });
    if (!farther.length) return region;
    places.push(...farther);
  }
}

import type { INumberedRig } from "./INumberedRig";

/**
 * Find the links and coordinates of a rig by their names in another rig of the same body, such as
 * one from which other links were left out.
 *
 * @returns For each link and each coordinate of `to` its number in `from`, -1 where that has none.
 */
export function matchRigs(
  from: Pick<INumberedRig, "links" | "coordinates">,
  to: Pick<INumberedRig, "links" | "coordinates">,
): { readonly links: Int32Array; readonly coordinates: Int32Array } {
  const linkIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < from.links.length; ++i) {
    const id: string = from.links[i]!.id;
    if (!linkIndex.has(id)) linkIndex.set(id, i);
  }
  const coordIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < from.coordinates.length; ++i) {
    const { of, axis } = from.coordinates[i]!;
    const key: string = `${of}\0${axis}`;
    if (!coordIndex.has(key)) coordIndex.set(key, i);
  }
  return {
    links: Int32Array.from(to.links, ({ id }) => linkIndex.get(id) ?? -1),
    coordinates: Int32Array.from(
      to.coordinates,
      ({ of, axis }) => coordIndex.get(`${of}\0${axis}`) ?? -1,
    ),
  };
}

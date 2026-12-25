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
  return {
    links: Int32Array.from(to.links, ({ id }) => from.links.findIndex((one) => one.id === id)),
    coordinates: Int32Array.from(to.coordinates, ({ of, axis }) =>
      from.coordinates.findIndex((one) => one.of === of && one.axis === axis),
    ),
  };
}

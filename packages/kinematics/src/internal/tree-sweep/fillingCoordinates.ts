import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Name the coordinates of a rig that say how full the rooms of a link are. */
export function fillingCoordinates(
  { rig, links, coordinates }: IAutoMovieResolvedRig,
  link: number,
): ReadonlySet<number> {
  const { contents = [] } = rig.links.find(({ id }) => id === links[link]!.id)!;
  return new Set(
    contents.flatMap(({ channels }) =>
      channels.map(({ id }) =>
        coordinates.findIndex(({ of, axis }) => axis === null && of === id),
      ),
    ).filter((coordinate) => coordinate >= 0),
  );
}

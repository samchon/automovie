import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/** How far the drawn surface of each link of each body stands out of its solids, where its rig states it. */
export function drawnLinks(
  bodies: IAutoMovieResolvedStaging["bodies"],
): readonly (readonly (number | undefined)[])[] {
  return bodies.map(({ rig }) => {
    const stated: ReadonlyMap<string, number | undefined> = new Map(
      rig.rig.links.map(({ drawn, id }) => [id, drawn]),
    );
    return rig.links.map(({ id }) => stated.get(id));
  });
}

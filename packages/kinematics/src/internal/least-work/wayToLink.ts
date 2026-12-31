import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** Name the root and the coordinates that carry a link, those nearer to the root first. */
export function wayToLink(
  { bodies }: IAutoMovieResolvedStaging,
  body: number,
  link: number,
): IAutoMovieResolvedPart.IUnknown {
  const { links } = bodies[body]!.rig;
  const coordinates: number[] = [];
  for (let at: number = link; at >= 0; at = links[at]!.parent)
    for (let slot: number = links[at]!.count -
      1; slot >= 0; --slot)
      coordinates.push(links[at]!.first + slot);
  return { body, root: true, coordinates: Int32Array.from(coordinates.reverse()) };
}

import type { IAutoMovieRigLink } from "@automovie/interface";

/** Give each link how far it is drawn outside its solids, where that is known. */
export function layDrawn(
  links: readonly IAutoMovieRigLink[],
  far: Readonly<Record<string, number>>,
): readonly IAutoMovieRigLink[] {
  return links.map((link): IAutoMovieRigLink =>
    Object.hasOwn(far, link.id) ? { ...link, drawn: far[link.id]! } : link,
  );
}

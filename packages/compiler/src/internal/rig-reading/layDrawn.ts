import type { IAutoMovieRigLink } from "@automovie/interface";

/** Give each link how far it is drawn outside its solids, where that is known. */
export function layDrawn(
  links: readonly IAutoMovieRigLink[],
  far: Readonly<Record<string, number>>,
): readonly IAutoMovieRigLink[] {
  let changed: boolean = false;
  for (let i: number = 0; i < links.length; ++i) {
    const link: IAutoMovieRigLink = links[i]!;
    if (Object.hasOwn(far, link.id) && !Object.is(link.drawn, far[link.id])) {
      changed = true;
      break;
    }
  }
  if (!changed) return links;
  return links.map((link): IAutoMovieRigLink =>
    Object.hasOwn(far, link.id) && !Object.is(link.drawn, far[link.id])
      ? { ...link, drawn: far[link.id]! }
      : link,
  );
}

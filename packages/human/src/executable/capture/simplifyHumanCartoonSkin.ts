import type { IAutoMovieHumanParameters } from "@automovie/interface";

/**
 * The same person with the skin that a cartoon paints: no pores, no sheen and a
 * faint flush, which flat light would show as dirt and stains. A person without
 * an authored skin stays as they are.
 */
export function simplifyHumanCartoonSkin<
  Author extends Pick<IAutoMovieHumanParameters, "appearance">,
>(author: Author): Author {
  const skin = author.appearance?.skin;
  return skin === undefined
    ? author
    : {
        ...author,
        appearance: {
          ...author.appearance,
          skin: { ...skin, pores: 0, oiliness: 0, flush: Math.min(skin.flush ?? 0.5, 0.3) },
        },
      };
}

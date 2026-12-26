import type { AutoMovieModelJointKind } from "@automovie/interface";

/**
 * The sRGB colour of the marks of each kind of joint and of a `site`, distinct where they
 * are drawn together.
 *
 * `0xe377c2` (pink) and `0x7f7f7f` (middle grey) are drawn from the Tableau 10 /
 * Matplotlib categorical palette for colour-vision distinction; `0x1a1a1a` is
 * near-black (sRGB 10% channel level) for point sites.
 *
 * @reference [Matplotlib Tableau 10 palette](https://matplotlib.org/stable/users/explain/colors/colors.html): categorical mark colours tab:pink (#e377c2) and tab:gray (#7f7f7f)
 */
export const AFFORDANCE_MARK_COLORS: Readonly<
  Record<AutoMovieModelJointKind | "site", number>
> = {
  site: 0x1a1a1a,
  hinge: 0xe377c2,
  slider: 0x7f7f7f,
};

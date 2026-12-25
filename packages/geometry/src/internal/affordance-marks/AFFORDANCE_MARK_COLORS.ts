import type { AutoMovieModelJointKind } from "@automovie/interface";

/**
 * The sRGB colour of the marks of each kind of joint and of a `site`, distinct where they
 * are drawn together.
 */
export const AFFORDANCE_MARK_COLORS: Readonly<
  Record<AutoMovieModelJointKind | "site", number>
> = {
  site: 0x1a1a1a,
  hinge: 0xe377c2,
  slider: 0x7f7f7f,
};

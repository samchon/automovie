/** Places shared grip and stacking frames on small tabletop objects. */
/**
 * The shared tabletop contact ids: `grip`, a precision pinch at the upper
 * face's centre with `+Y` up; `base`, an unrotated socket at the underside's
 * centre, the model's origin; and `top`, an unrotated socket at the upper
 * face's centre that another piece's `base` stacks on.
 */
export type TabletopStackContact = "grip" | "base" | "top";

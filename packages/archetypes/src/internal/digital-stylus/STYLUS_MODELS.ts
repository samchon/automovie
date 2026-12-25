import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeStylus } from "../../models/props/instrument/AutoMovieArchetypeStylus";

/**
 * The published size and mass of each pen, metres and kilograms.
 *
 * @reference [Windows Central, Microsoft Surface Pen](https://www.windowscentral.com/everything-you-need-know-about-new-surface-pen):
 *   145 x 9.5 mm and 20 g.
 * @reference [Wacom Pro Pen 2 KP-504E (dimensions)](https://www.toppc.ee/en/c/125-graphics-tablets/146202-wacom-pro-pen-2):
 *   155 x 15 mm.
 * @reference [Wacom Pro Pen 2 KP-504E (weight)](https://estore.wacom.com/en-us/kp504e.html):
 *   15 g.
 */
export const STYLUS_MODELS = {
  surfacePen: { figures: { length: 0.145, diameter: 0.0095, mass: 0.02 } },
  proPen2: { figures: { length: 0.155, diameter: 0.015, mass: 0.015 } },
} satisfies Readonly<
  Record<string, IAutoMovieModelOption<AutoMovieArchetypeStylus.Dimension> & {
    figures: Readonly<Record<AutoMovieArchetypeStylus.Published, number>>;
  }>
>;

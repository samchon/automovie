import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeStylus } from "../../models/props/instrument/AutoMovieArchetypeStylus";

/**
 * The published size and mass of each pen, metres and kilograms.
 *
 * @reference Microsoft Surface Pen, 145 x 9.5 mm and 20 g,
 *   https://www.windowscentral.com/everything-you-need-know-about-new-surface-pen
 * @reference Wacom Pro Pen 2 KP-504E, 155 x 15 mm,
 *   https://www.toppc.ee/en/c/125-graphics-tablets/146202-wacom-pro-pen-2, and
 *   15 g, https://estore.wacom.com/en-us/kp504e.html
 */
export const STYLUS_MODELS: Readonly<
  Record<
    AutoMovieArchetypeStylus.Model,
    IAutoMovieModelOption<AutoMovieArchetypeStylus.Dimension> & {
      figures: Readonly<Record<AutoMovieArchetypeStylus.Published, number>>;
    }
  >
> = {
  surfacePen: { figures: { length: 0.145, diameter: 0.0095, mass: 0.02 } },
  proPen2: { figures: { length: 0.155, diameter: 0.015, mass: 0.015 } },
};

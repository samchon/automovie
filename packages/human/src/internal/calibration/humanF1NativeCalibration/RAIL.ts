import "../../../generation/AutoMovieHumanF1NativeSites";
import { AutoMovieHumanF1RootRails } from "../../../generation/AutoMovieHumanF1RootRails";

import type { IFields } from "./IFields";

export const RAIL: Record<keyof IFields["roots"], number> = {
  arm: AutoMovieHumanF1RootRails.landing.arm,
  leg: AutoMovieHumanF1RootRails.landing.leg,
  breast: AutoMovieHumanF1RootRails.landing.breast,
  nose: AutoMovieHumanF1RootRails.landing.nose,
};

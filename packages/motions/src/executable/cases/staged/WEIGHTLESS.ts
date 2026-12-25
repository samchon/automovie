import type { IAutoMovieRigMass } from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";

/** The root of a soft thing, whose matter has all its weight. */
export const WEIGHTLESS: IAutoMovieRigMass = { mass: 0, centre: ORIGIN, moments: ORIGIN, products: ORIGIN };

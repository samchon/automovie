import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/** A girth of the body that sets the size of a trunk or a limb. */
export type HumanLimbTape = Extract<keyof IAutoMovieHumanBodyMeasures, `${string}Circumference`>;

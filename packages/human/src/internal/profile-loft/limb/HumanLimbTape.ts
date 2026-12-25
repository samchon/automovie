import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/** A girth of the body that sets the size of a trunk or a limb. Everybody has it, while the top hip girth is there only where the person states it. */
export type HumanLimbTape = Exclude<Extract<keyof IAutoMovieHumanBodyMeasures, `${string}Circumference`>, "highHipCircumference">;

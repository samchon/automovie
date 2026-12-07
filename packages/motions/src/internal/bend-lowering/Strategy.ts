import { BEND_LOWER_KNEE } from "./BEND_LOWER_KNEE";

export type Strategy = Exclude<keyof typeof BEND_LOWER_KNEE, "stoop">;

import type { HUMAN_HEADBOARD_MEANS } from "./HUMAN_HEADBOARD_MEANS";

/** A landmark of the survey's mean heads. */
export type HumanHeadboardLandmark = Exclude<keyof (typeof HUMAN_HEADBOARD_MEANS)[0], "headLength" | "infraorbitaleAhead">;

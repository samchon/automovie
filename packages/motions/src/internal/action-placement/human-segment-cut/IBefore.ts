import type { IAutoMovieScheduleEntry } from "@automovie/interface";

/**
 * What `row` reads of the previous action's schedule entry: its cut and end.
 */
export type IBefore = Pick<IAutoMovieScheduleEntry, "cut" | "end">;

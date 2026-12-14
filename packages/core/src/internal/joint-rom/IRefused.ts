import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/*
 * One chart's merged refused arcs, or every swivel.
 */
export type IRefused = IAutoMovieSwivelArcs.IArc[] | "all";

/** A standard normal value for a step index, independent for each part of a step that varies. */
export type GaitDraw = (step: number, part: "period" | "length" | "width") => number;

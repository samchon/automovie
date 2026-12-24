import type { IMeasureReader } from "./IMeasureReader";

/** A measure that is read from how one frame is seen from another. */
export type ITrackReader = Extract<IMeasureReader, { readonly type: "distance" | "angle" | "direction" | "speed" }>;

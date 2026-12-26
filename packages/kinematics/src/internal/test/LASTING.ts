import type { IAutoMovieStagingInterval } from "@automovie/interface";

/** From the instant `start` to the end. What is wished so long goes along with its target. */
export const LASTING: IAutoMovieStagingInterval = { type: "interval", from: { type: "instant", id: "start" }, to: null };

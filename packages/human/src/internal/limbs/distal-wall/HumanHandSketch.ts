import type { HumanDistalSketch } from "./HumanDistalSketch";

/** Joint name and signed path distance in mm followed by four signed contacts and arc readings. */
export type HumanHandSketch = HumanDistalSketch<readonly [joint: string, offsetMm: number]>;

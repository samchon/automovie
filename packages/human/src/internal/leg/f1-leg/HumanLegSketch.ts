import type { HumanJointSketch } from "../../conic/measured-section/HumanJointSketch";

/** Joint turns along the continuous path from the hip to the forefoot. */
export type HumanLegSketch = HumanJointSketch<"hip" | "knee" | "ankle" | "ball">;

import type { HumanJointSketch } from "../../conic/measured-section/HumanJointSketch";

/** Shoulder socket, elbow turn and wrist turn in distal path order. */
export type HumanArmSketch = HumanJointSketch<"shoulder" | "elbow" | "wrist">;

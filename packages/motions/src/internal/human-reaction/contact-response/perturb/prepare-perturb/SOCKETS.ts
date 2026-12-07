import type { PlanSocket } from "./PlanSocket";

/**
 * Each side's heel, ball and toe sockets, left then right.
 */
export const SOCKETS: readonly (readonly PlanSocket[])[] = [
  ["heelLeft", "ballLeft", "toeLeft"],
  ["heelRight", "ballRight", "toeRight"],
];

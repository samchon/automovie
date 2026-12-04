import { ORDER } from "./ORDER";

export const PHASES: number[] = Array.from(
  { length: ORDER },
  (_: unknown, j: number): number => (2 * Math.PI * j) / ORDER,
);

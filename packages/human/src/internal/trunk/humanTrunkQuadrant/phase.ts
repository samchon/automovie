import { ORDER } from "./ORDER";

export function phase(knot: number): number {
  return (2 * Math.PI * knot) / ORDER;
}

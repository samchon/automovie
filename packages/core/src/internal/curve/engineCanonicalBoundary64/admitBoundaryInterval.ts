import { admitBoundaryUnit } from "./admitBoundaryUnit";

export function admitBoundaryInterval(start: number, end: number): void {
  admitBoundaryUnit(start);
  admitBoundaryUnit(end);
  if (start === end) throw new Error("Boundary interval endpoints must differ");
}

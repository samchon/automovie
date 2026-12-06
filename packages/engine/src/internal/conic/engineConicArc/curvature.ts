import { curvature as fieldCurvature } from "../engineConicArcField/curvature";
import { NUMBER } from "../engineConicFieldJet/NUMBER";

/** Endpoint curvature of the arc at extent `a` across extent `b`. */
export function curvature(a: number, b: number, r: number): number {
  return fieldCurvature(
    NUMBER,
    a,
    b,
    r,
  );
}

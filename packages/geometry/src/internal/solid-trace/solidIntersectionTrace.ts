
import { SOLID_INTERSECTION_CLOSING_STEPS } from "./SOLID_INTERSECTION_CLOSING_STEPS";
import { SOLID_INTERSECTION_WALK_POINTS } from "./SOLID_INTERSECTION_WALK_POINTS";
import { SOLID_INTERSECTION_WALK_STEPS } from "./SOLID_INTERSECTION_WALK_STEPS";
import { solidIntersectionTraceCreate } from "./solidIntersectionTraceCreate";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";

export function solidIntersectionTrace(
  input: IAutoMovieSolidIntersection.IInput,
): IAutoMovieSolidIntersection.IResult {
  return solidIntersectionTraceCreate(
    input,
    SOLID_INTERSECTION_WALK_STEPS,
    SOLID_INTERSECTION_WALK_POINTS,
    SOLID_INTERSECTION_CLOSING_STEPS,
  );
}

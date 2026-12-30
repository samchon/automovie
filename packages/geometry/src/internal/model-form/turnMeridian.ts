import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelEllipticArc,
  IAutoMovieModelShapeTube,
} from "@automovie/interface";

import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import type { ITurnedPoint } from "../form-geometry/ITurnedPoint";
import { revolveProfile } from "../form-geometry/revolveProfile";
import { FormFailure } from "./FormFailure";
import { drawingBudget } from "./drawingBudget";
import { meridianPoints } from "./meridianPoints";
import { revolveArc } from "./revolveArc";
import { roundSegments } from "./roundSegments";

/**
 * The closed surface of a meridian turned about Y. Ends off the axis are closed by flat
 * discs, and one that returns to its start is a ring, open round the axis.
 */
export function turnMeridian(
  meridian: readonly (ITurnedPoint | IAutoMovieModelEllipticArc | IAutoMovieModelDrawing.IRadialSpan)[],
  arc?: IAutoMovieModelShapeTube.IArc,
  closed = false,
): IAutoMovieMesh {
  const expanded = meridianPoints(meridian, "explicit");
  if (expanded.length < 2) throw new RangeError("A meridian needs two points.");
  let radius: number = 0;
  for (const { x, z = x } of expanded) radius = Math.max(radius, x, z);
  const segments: number = roundSegments(radius, arc ? arc.to - arc.from : 360);
  drawingBudget((expanded.length + 2) * (segments + 1));
  const profile: ITurnedPoint[] = expanded;
  const first: ITurnedPoint = profile[0]!;
  const last: ITurnedPoint = profile.at(-1)!;
  // A meridian that returns to its start bounds a ring, which is open round the axis.
  const joined = first.x === last.x && first.y === last.y;
  if (closed && !joined) profile.push(first);
  const ring = closed || joined;
  if (!ring) {
    if (first.x !== 0) profile.unshift({ x: 0, y: first.y });
    if (last.x !== 0) profile.push({ x: 0, y: last.y });
  }
  if (arc && arc.to - arc.from < 360)
    return revolveArc(ring ? profile.slice(1) : profile, { ...arc, segments });
  const result = revolveProfile(
    { profile, segments },
    {
      vertices: CREATE_CONSTRUCTION_PROFILE_GRID_CELLS,
      indices: 6 * CREATE_CONSTRUCTION_PROFILE_GRID_CELLS,
    },
  );
  if (!result.success) throw new FormFailure("model.drawing", result.errors);
  return result.value;
}

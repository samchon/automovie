import type { PlainStatement } from "./PlainStatement";
import { addShift } from "./addShift";
import { readShift } from "./readShift";

/** Add the shift of each point of a way to its place, so nothing after this step knows of shifts. */
export function foldShifts(statement: PlainStatement): PlainStatement {
  if (statement.type !== "path" || statement.course.type !== "points")
    return statement;
  const { course } = statement;
  return {
    ...statement,
    course: {
      ...course,
      points: course.points.map(({ shift, ...point }) =>
        shift === undefined
          ? point
          : { ...point, place: addShift(point.place, readShift.fold(shift)) },
      ),
    },
  };
}

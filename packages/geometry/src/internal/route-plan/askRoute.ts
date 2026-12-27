import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
} from "@automovie/interface";

import { sinBinary64 } from "../binary64/binary64Operations";
import { beside } from "../family/beside";
import { missGeometry } from "../geometry-result/missGeometry";
import { weldDistance } from "../mesh-topology/weldDistance";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { planRoute } from "./planRoute";

/**
 * Plan a way for whatever is asked.
 *
 * A body that turns on curves goes ahead or back, so a sideways course of it is told and the way is
 * planned with the others. Nothing is planned where the spacing is not positive, or where the body has no
 * shape, no contact or no course that is left, and all of these are told together.
 */
export function askRoute(
  props: IAutoMovieRoutePlan.IProps,
): IAutoMovieResult<
  IAutoMovieRoutePlan.IRoute,
  IAutoMovieGeometryError | IAutoMovieRouteError,
  IAutoMovieRoutePlan.IRoute | null
> {
  const { spacing, body } = props;
  const errors: IAutoMovieGeometryError[] = [];
  const courses: number[] = [];
  for (const [i, course] of body.turning.courses.entries()) {
    const aside: number = Math.abs(sinBinary64(course * DEG2RAD));
    if (body.turning.radius === 0 || aside <= weldDistance(Math.PI))
      courses.push(course);
    else
      errors.push(missGeometry("construction", "A body that turns on curves goes ahead or back only, so this course is left out.", {
        path: `$input.body.turning.courses[${i}]`, value: course, expected: "0 or 180 degrees",
        fix: "Leave the course out, or let the body turn on the spot with a radius of 0.",
      }));
  }
  const planned: number = errors.length;
  if (!(spacing > 0))
    errors.push(missGeometry("construction", "The spacing of a route is not positive.", {
      path: "$input.spacing", value: spacing, expected: "Metres above 0", fix: "State the metres between two searched places.",
    }));
  for (const [path, list, thing] of [
    ["shapes", body.shapes, "shape"],
    ["contacts", body.contacts, "contact"],
    ["turning.courses", courses, "way to go"],
  ] as const)
    if (list.length === 0)
      errors.push(missGeometry("construction", `The body has no ${thing}.`, {
        path: `$input.body.${path}`, value: list, expected: `At least one ${thing}`, fix: `State a ${thing} of the body.`,
      }));
  if (errors.length > planned) return { success: false, value: null, errors };
  const answer: ReturnType<typeof planRoute> = planRoute(
    errors.length === 0
      ? props
      : { ...props, body: { ...body, turning: { ...body.turning, courses } } },
  );
  return errors.length === 0
    ? answer
    : beside<IAutoMovieRoutePlan.IRoute, IAutoMovieGeometryError | IAutoMovieRouteError>(
        { success: false, value: null, errors },
        answer,
      );
}

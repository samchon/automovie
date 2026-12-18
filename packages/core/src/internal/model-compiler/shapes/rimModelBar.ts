import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLerp } from "../../vectors/vector3/prepareLerp";

/**
 * Where a leaning round bar with a flat end stops on its line, so that the end's
 * rim and not its centre meets the level of the point it runs to.
 *
 * A flat round end reaches its radius times the sine of the bar's lean below its
 * centre: the farthest point of a cylinder, `mjc_cylinderSupport` of MuJoCo
 * `da8449a12f` (`src/engine/engine_collision_convex.c`).
 *
 * @param from The other end's centre, in the model's axes with `+Y` up.
 * @param to The point this end runs to.
 * @returns The centre of this end.
 * @throws {Error} If the bar has no flat round end of a stated radius, lies level,
 *   or would be left no length.
 */
export function rimModelBar(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  bar: Pick<IAutoMovieModelShapeStrut, "radius" | "round">,
): IAutoMovieVector3 {
  const { radius, round } = bar;
  if (typeof radius !== "number" || round === true)
    throw new Error("only a flat round end of a stated radius stands on its rim");
  const rise: number = Math.abs(to.y - from.y);
  const run: number = Math.hypot(to.x - from.x, to.z - from.z);
  // The share of the line whose rise is what the rim reaches below the centre.
  const share: number =
    (radius * run) / (rise * Math.hypot(run, rise));
  if (!(share < 1))
    throw new Error("it lies too level for its rim to reach its end's level");
  return prepareLerp(to, from)(share);
}

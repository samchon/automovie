import { AutoMovieCoreMotionFlight } from "@automovie/core";

import type { AutoMovieMotionAircraft } from "../../../primitives/entity/aircraft/AutoMovieMotionAircraft";
import type { IAircraftResult } from "./IAircraftResult";
import { bindFlight } from "./bindFlight";
import { preparePropellerTurn } from "./preparePropellerTurn";

/**
 * Stage a fixed-wing takeoff, flight or landing on authored legs, turning a
 * bound propeller at the engine speed each leg implies.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
 */
export function flight<Link extends string>(
  props: AutoMovieMotionAircraft.IFlight<Link>,
): IAircraftResult<Link> {
  const { entity, course, propeller }: AutoMovieMotionAircraft.IFlight<Link> = props;
  return bindFlight(
    entity,
    AutoMovieCoreMotionFlight.prepare(course),
    propeller,
    (plan) => preparePropellerTurn(course, plan),
    "$input.course",
  );
}

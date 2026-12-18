import { AutoMovieCoreMotionFlight } from "@automovie/core";

import type { AutoMovieMotionAircraft } from "../../../primitives/entity/aircraft/AutoMovieMotionAircraft";
import type { IAircraftResult } from "./IAircraftResult";
import { PROPELLER_SPEEDS } from "./PROPELLER_SPEEDS";
import { bindFlight } from "./bindFlight";

/**
 * Stage a banked pass along an already timed trajectory, turning a bound
 * propeller at cruise power, 6 degrees per second per revolution per minute.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
 */
export function along<Link extends string>(
  props: AutoMovieMotionAircraft.IAlong<Link>,
): IAircraftResult<Link> {
  const { entity, propeller }: AutoMovieMotionAircraft.IAlong<Link> = props;
  return bindFlight(
    entity,
    AutoMovieCoreMotionFlight.along(props),
    propeller,
    ({ start, end }) => {
      const rate: number = 6 * PROPELLER_SPEEDS.cruise;
      return (t: number): number => rate * (Math.min(Math.max(t, start), end) - start);
    },
    "$input",
  );
}

import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import type { IAutoMovieMotionPose } from "@automovie/interface";

import type { AutoMovieMotionAircraft } from "../../../entity/AutoMovieMotionAircraft";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import { PROPELLER_SPEEDS } from "./PROPELLER_SPEEDS";
import { readPropeller } from "./readPropeller";

/**
 * Stage a banked pass along an already timed trajectory, turning a bound
 * propeller at cruise power, 6 degrees per second per revolution per minute.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
 */
export function along<Link extends string>(
  props: AutoMovieMotionAircraft.IAlong<Link>,
): AutoMovieMotionAircraft.IResult<Link> | AutoMovieMotionAircraft.IBindingRefusal {
  const { entity, propeller }: AutoMovieMotionAircraft.IAlong<Link> = props;
  const sign: number | AutoMovieMotionAircraft.IBindingRefusal =
    propeller === undefined ? 0 : readPropeller(entity, propeller);
  if (typeof sign !== "number") return sign;
  const prepared: ReturnType<typeof AutoMovieEngineMotionFlight.along> =
    AutoMovieEngineMotionFlight.along(props);
  if (!prepared.success) return prepared;
  if (propeller === undefined) return bindEntityRootMotion(entity, prepared.value);
  const { start, end }: AutoMovieEngineMotionFlight.IPlan = prepared.value;
  const rate: number = sign * 6 * PROPELLER_SPEEDS.cruise;
  return bindEntityRootMotion(
    entity,
    prepared.value,
    (t: number): IAutoMovieMotionPose<Link>["travels"] =>
      ({
        [propeller]: rate * (Math.min(Math.max(t, start), end) - start),
      }) as IAutoMovieMotionPose<Link>["travels"],
  );
}

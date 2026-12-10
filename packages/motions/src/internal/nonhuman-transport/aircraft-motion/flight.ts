import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import type { IAutoMovieMotionPose } from "@automovie/interface";

import type { AutoMovieMotionAircraft } from "../../../entity/AutoMovieMotionAircraft";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import { preparePropellerTurn } from "./preparePropellerTurn";
import { readPropeller } from "./readPropeller";

/**
 * Stage a fixed-wing takeoff, flight or landing on authored legs, turning a
 * bound propeller at the engine speed each leg implies.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
 */
export function flight<Link extends string>(
  props: AutoMovieMotionAircraft.IFlight<Link>,
): AutoMovieMotionAircraft.IResult<Link> | AutoMovieMotionAircraft.IBindingRefusal {
  const { entity, course, propeller }: AutoMovieMotionAircraft.IFlight<Link> = props;
  const sign: number | AutoMovieMotionAircraft.IBindingRefusal =
    propeller === undefined ? 0 : readPropeller(entity, propeller);
  if (typeof sign !== "number") return sign;
  const prepared: ReturnType<typeof AutoMovieEngineMotionFlight.prepare> =
    AutoMovieEngineMotionFlight.prepare(course);
  if (!prepared.success) return prepared;
  if (propeller === undefined) return bindEntityRootMotion(entity, prepared.value);
  const turned: (t: number) => number = preparePropellerTurn(course, prepared.value);
  return bindEntityRootMotion(
    entity,
    prepared.value,
    (t: number): IAutoMovieMotionPose<Link>["travels"] =>
      ({ [propeller]: sign * turned(t) }) as IAutoMovieMotionPose<Link>["travels"],
  );
}

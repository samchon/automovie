import type { sized } from "../../../internal/whole-body/sized";
import { shifted } from "../../../internal/statement/shifted";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { circled } from "./circled";
import { floorWay } from "./floorWay";

/**
 * A part of the person `a` at the end of a limb that has turned up about a joint.
 *
 * @param joint Where the joint is over the ground.
 * @param reach From the joint to the part, negative where the limb points back.
 * @param degrees From level ahead up, or from level back down.
 */
export function raisedAbout(part: string, joint: sized.IShift, reach: sized.ILength, degrees: number): IAutoMovieMotionPlacing {
  const placing: IAutoMovieMotionPlacing = floorWay.raised(part, { y: 0, z: 0 });
  return { ...placing, in: circled(shifted(placing.in, joint), { z: reach }, "x", -degrees) };
}

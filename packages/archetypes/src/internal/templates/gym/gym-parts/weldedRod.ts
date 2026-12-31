import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";

/**
 * One round rod of a frame that is welded or bent from rods of one matter, so that it takes its
 * share of the frame's weight by volume.
 *
 * @param from Middle of the first end.
 * @param to Middle of the second end.
 * @param radius Metres.
 * @param color `#rrggbb`.
 */
export function weldedRod(
  from: IStandingBodies.Point,
  to: IStandingBodies.Point,
  radius: IStandingBodies.Measure,
  material: string,
  color: string,
): IStandingBodies.IWeighed {
  return {
    ...strutBetween(from, to, radius),
    material,
    color,
    weight: { type: "allocated" },
  };
}

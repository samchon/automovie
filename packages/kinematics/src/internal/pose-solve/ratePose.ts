import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";

/**
 * Write the rates of the unknowns onto a pose.
 *
 * @param rates One number for each unknown, radians or metres per second. All that is no
 *   unknown keeps its own rate.
 */
export function ratePose(
  { bodies, freedoms }: Pick<IPoseProblem, "bodies" | "freedoms">,
  pose: IAutoMovieResolvedPose,
  rates: Float64Array,
): IAutoMovieResolvedPose {
  return {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: IPoseProblem.IBody | undefined = bodies.find(
        ({ body }) => body === one.body,
      );
      if (own === undefined || one.velocity === null || one.rates === null)
        return one;
      const { root, first, columns } = own;
      const at = (offset: number): number => rates[first + offset]! * freedoms[first + offset]!.scale;
      return {
        ...one,
        velocity: root
          ? {
              linear: { x: at(0), y: at(1), z: at(2) },
              angular: { x: at(3), y: at(4), z: at(5) },
            }
          : one.velocity,
        rates: one.rates.map((rate: number, coordinate: number): number => {
          const unknown: number = columns[coordinate]!;
          return unknown < 0 ? rate : rates[unknown]! * freedoms[unknown]!.scale;
        }),
      };
    }),
  };
}

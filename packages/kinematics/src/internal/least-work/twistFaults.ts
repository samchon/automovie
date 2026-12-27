import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { twistBorders } from "../staging-reporting/twistBorders";
import { twistPlane } from "../staging-reporting/twistPlane";
import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { cubicFaults } from "./cubicFaults";
import { cubicLevels } from "./cubicLevels";
import { restartCubic } from "./restartCubic";
import { sumCubics } from "./sumCubics";

/**
 * Compare the twist of a ball with the bound that its swing leaves.
 *
 * The time is cut where the swing passes a line at which another plane of the bound can begin
 * to hold. Between two of them the twist less the plane is one cubic, so its test is exact.
 * The two bounds and all stretches of one joint use the same swing lines.
 */
export function twistFaults(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
): (
  stretch: IJointStretch,
  of: keyof IAutoMovieRigRange,
  bounds: ICubicBounds,
) => IFault[] {
  let borders: ReturnType<typeof twistBorders> | undefined;
  return ({ start, seconds, curves: [across, along, twist] }, of, bounds) => {
    borders ??= twistBorders(samples);
    const swings: readonly Float64Array[] = [across!, along!];
    const cuts: readonly number[] = [
      0,
      ...borders
        .flatMap(({ weights, value }): number[] => cubicLevels(sumCubics(swings, weights, 0), seconds, value))
        .sort((a: number, b: number): number => a - b),
      seconds,
    ];
    const faults: IFault[] = [];
    for (let index: number = 1; index < cuts.length; ++index) {
      const [from, to]: readonly [number, number] = [
        cuts[index - 1]!,
        cuts[index]!,
      ];
      if (from === to && seconds > 0) continue;
      const [x, y] = swings.map((one: Float64Array): number =>
        one.reduceRight(
          (sum: number, part: number): number => (sum * (from + to)) / 2 + part,
          0,
        ),
      );
      const { base, slopes } = twistPlane(samples, of, x!, y!);
      const line: Float64Array = sumCubics(
        [...swings, twist!],
        [...slopes.map((slope: number): number => -slope), 1],
        -base,
      );
      faults.push(
        ...cubicFaults(restartCubic(line, from), start + from, to - from, bounds),
      );
    }
    return faults;
  };
}

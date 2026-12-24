import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { IComfortPart } from "./IComfortPart";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureSource } from "./IMeasureSource";
import { comfortControls } from "./comfortControls";
import { comfortCuts } from "./comfortCuts";
import { controlRange } from "./controlRange";
import { coordinateCubic } from "./coordinateCubic";
import { coordinateValue } from "./coordinateValue";
import { findComforts } from "./findComforts";
import { instantRange } from "./instantRange";
import { missingBody } from "./missingBody";
import { rangeOf } from "./rangeOf";
import { sourceOpen } from "./sourceOpen";

/**
 * How unwelcome the pose of a body is to it: the sum of the squares that its rig states.
 *
 * Between two cuts the sum over all coordinates is one polynomial of degree 6. Its control
 * values are added before their range is taken, because the ranges of single coordinates
 * added to each other are wider.
 */
export function sourceComfort(
  context: IMeasureContext,
  number: number,
  by: readonly IAutoMovieResolvedCoordinateUse[] | null,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const { motion } = context;
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const uses = findComforts(context.staging.bodies[number]!, by);
  if (typeof uses === "string") return sourceOpen("1", uses);
  const at = (second: number, side: AutoMovieCompilerSide): number =>
    uses.reduce((sum, { coordinate, parts }) => {
      const value: number = coordinateValue(motion, body, coordinate, second, side);
      const { origin, value: begin, slope, bend }: IComfortPart = parts.find(({ most }) => value <= most)!;
      const x: number = value - origin;
      return sum + begin + (slope + bend * x) * x;
    }, 0);
  return {
    unit: "1",
    cuts: comfortCuts(motion, body, uses, interval),
    enclose: (start, end) => {
      const absent = missingBody(body, start, "right");
      if (absent) return absent;
      const sum: number[] = new Array<number>(7).fill(0);
      for (const { coordinate, parts } of uses)
        comfortControls(parts, coordinateCubic(motion, body, coordinate, start), end - start).controls.forEach((one, index) => {
          sum[index] = sum[index]! + one;
        });
      const [least, most] = controlRange(sum);
      return rangeOf({ least, most, first: sum[0]!, last: sum[6]! }, "proof");
    },
    read: (second, side) => missingBody(body, second, side) ?? instantRange(at(second, side)),
  };
}

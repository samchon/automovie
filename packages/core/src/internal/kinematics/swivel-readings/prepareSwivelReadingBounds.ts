import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import type { IOuterBounds } from "./IOuterBounds";
import type { ISwivelJointRead } from "./ISwivelJointRead";
import type { SwivelReadInput } from "./SwivelReadInput";
import { prepareMiddleBounds } from "./prepareMiddleBounds";
import { prepareOuterBounds } from "./prepareOuterBounds";
import { readAngle } from "./readAngle";

export function prepareSwivelReadingBounds(
  [lo, hi]: [number, number],
  alternate: boolean,
): (source: SwivelReadInput) => IAutoMovieSwivelArcs.ISinusoid[] {
  if (hi - lo >= 360) return (): [] => [];
  const middle: (
    sine: IAutoMovieSwivelArcs.ISinusoid,
  ) => IAutoMovieSwivelArcs.ISinusoid[] = prepareMiddleBounds(
    lo,
    hi,
    alternate,
  );
  const straight: IOuterBounds = prepareOuterBounds(lo, hi, alternate, 1);
  const mirrored: IOuterBounds = prepareOuterBounds(lo, hi, alternate, -1);
  return (source: SwivelReadInput): IAutoMovieSwivelArcs.ISinusoid[] => {
    const read: ISwivelJointRead = readAngle(source);
    return read.type === "middle"
      ? middle(read.sine)
      : (read.turn === 1 ? straight : mirrored)(read);
  };
}

import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipAngles } from "./IClipAngles";
import type { IClipMotion } from "./IClipMotion";
import { solveAxisAngles } from "./solveAxisAngles";
import { turnAbout } from "./turnAbout";

/**
 * The turning coordinates of a joint whose attitude is nearest to a wanted one.
 *
 * A held coordinate is moved to the other side: the turns behind it are taken about
 * axes that it has already turned, and it goes behind them all. So any joint becomes one
 * with up to three free axes.
 *
 * @param wanted The attitude in the joint's frame.
 * @param held Which coordinates keep `before`. Those of a ball are never held.
 * @param before Degrees that are kept where nothing decides a coordinate.
 */
export function solveJointAngles(
  motion: IClipMotion,
  wanted: IAutoMovieQuaternion,
  held: readonly boolean[],
  before: readonly number[],
): readonly IClipAngles[] {
  if (motion.ball) return [solveBall(motion, wanted, before)];
  let behind: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
  const free: number[] = [];
  const axes: IAutoMovieVector3[] = [];
  motion.turns.forEach(({ axis, spare }, index) => {
    if (held[index] || spare) {
      behind = AutoMovieGeometryQuaternion.multiply(behind, turnAbout(axis, AutoMovieGeometryMath.radians(before[index]!)));
      return;
    }
    free.push(index);
    axes.push(AutoMovieGeometryQuaternion.rotateVector(behind, axis));
  });
  return solveAxisAngles(AutoMovieGeometryQuaternion.multiply(wanted, AutoMovieGeometryQuaternion.inverse(behind)), axes, free.map((
    index,
  ) => AutoMovieGeometryMath.radians(before[index]!)))
    .map((solution) => {
      const angles: number[] = [...before];
      const open: boolean[] = motion.turns.map(() => true);
      free.forEach((index, order) => {
        open[index] = solution.open[order]!;
        if (!open[index]) angles[index] = AutoMovieGeometryMath.degrees(solution.angles[order]!);
      });
      return { angles, open };
    });
}

/** The twist about the ball's axis, then the shortest way of that axis. */
function solveBall(
  motion: IClipMotion,
  wanted: IAutoMovieQuaternion,
  before: readonly number[],
): IClipAngles {
  const [side, across, axis] = motion.turns.map(
    (turn) => turn.axis,
  ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  const sine: number = AutoMovieGeometryVector3.dot(wanted, axis);
  const open: boolean = AutoMovieGeometryMath.hypot(sine, wanted.w) < CLIP_DEGENERATE;
  const twist: number = open
    ? AutoMovieGeometryMath.radians(before[2]!)
    : 2 * AutoMovieGeometryMath.atan2(sine, wanted.w);
  const swing: IAutoMovieVector3 = AutoMovieGeometryRotationOperations.rotationVectorLog(
    AutoMovieGeometryQuaternion.multiply(wanted, turnAbout(axis, -twist)),
  );
  return {
    angles: [
      AutoMovieGeometryMath.degrees(AutoMovieGeometryVector3.dot(swing, side)),
      AutoMovieGeometryMath.degrees(AutoMovieGeometryVector3.dot(swing, across)),
      open ? before[2]! : AutoMovieGeometryMath.degrees(twist),
    ],
    open: [false, false, open],
  };
}

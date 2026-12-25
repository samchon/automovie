import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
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
  let behind: IAutoMovieQuaternion = Q.identity();
  const free: number[] = [];
  const axes: IAutoMovieVector3[] = [];
  motion.turns.forEach(({ axis, spare }, index) => {
    if (held[index] || spare) {
      behind = Q.multiply(behind, turnAbout(axis, M.radians(before[index]!)));
      return;
    }
    free.push(index);
    axes.push(Q.rotateVector(behind, axis));
  });
  return solveAxisAngles(Q.multiply(wanted, Q.inverse(behind)), axes, free.map((
    index,
  ) => M.radians(before[index]!)))
    .map((solution) => {
      const angles: number[] = [...before];
      const open: boolean[] = motion.turns.map(() => true);
      free.forEach((index, order) => {
        open[index] = solution.open[order]!;
        if (!open[index]) angles[index] = M.degrees(solution.angles[order]!);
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
  const sine: number = V.dot(wanted, axis);
  const open: boolean = M.hypot(sine, wanted.w) < CLIP_DEGENERATE;
  const twist: number = open
    ? M.radians(before[2]!)
    : 2 * M.atan2(sine, wanted.w);
  const swing: IAutoMovieVector3 = AutoMovieGeometryRotationOperations.rotationVectorLog(
    Q.multiply(wanted, turnAbout(axis, -twist)),
  );
  return {
    angles: [
      M.degrees(V.dot(swing, side)),
      M.degrees(V.dot(swing, across)),
      open ? before[2]! : M.degrees(twist),
    ],
    open: [false, false, open],
  };
}

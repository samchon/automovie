import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IPasses } from "../leg-solving/IPasses";

/**
 * Tell in how many seconds a coordinate has to come to rest behind its last target, or `null` when
 * what it still runs there fits into its range.
 *
 * Only a stated share can ask for more than there is. Where the share follows from the speed, it is
 * chosen so that the rest fits. A coordinate that brakes evenly over the room `g` from the rate `v`
 * needs `2 g / v`. One without any room cannot be stopped in time, and its range is told as passed.
 *
 * @param props.way How far it goes to the target.
 * @param props.rate Its rate there, or `null` when it follows from the share.
 * @param props.value What it has there, with everything that is added.
 */
export function stopBehind(
  passes: Pick<IPasses, "shapeStep">,
  props: {
    readonly time: AutoMovieKinematicsApproachLaying.ITime;
    readonly second: number;
    readonly way: number;
    readonly rate: number | null;
    readonly value: number;
    readonly least: number;
    readonly most: number;
  },
): IAutoMovieStagingResult<number | null> {
  const { time, second, way, value } = props;
  const seconds: number = second - time.begin;
  if (time.share === null || seconds <= 0)
    return { success: true, value: null };
  const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = passes.shapeStep(
    {
      peak: time.peak,
      meets: { type: "share", share: time.share },
    },
  );
  if (!step.success) return step;
  const { done, product } = step.value;
  const rate: number = props.rate ?? (product * way) / seconds;
  const speed: number = Math.abs(rate);
  if (speed === 0 || product === 0) return { success: true, value: null };
  const run: number = (speed * seconds * (1 - done)) / (done * product);
  const room: number = rate > 0 ? props.most - value : value - props.least;
  return {
    success: true,
    value: room <= 0 || run <= room ? null : (2 * room) / speed,
  };
}

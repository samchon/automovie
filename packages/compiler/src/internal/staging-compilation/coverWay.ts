import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedDuration,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ICoveredWay } from "./ICoveredWay";
import type { IMoving } from "./IMoving";
import type { IWorld } from "./IWorld";
import { bendsOf } from "./bendsOf";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { frameMotion } from "./frameMotion";
import { lateBends } from "./lateBends";
import { lifeOfFrames } from "./lifeOfFrames";
import { relativeMotion } from "./relativeMotion";
import { secondsWithin } from "./secondsWithin";

/**
 * Longest time between two readings of a speed, seconds. A speed that changes by 5 m/s in every second is
 * then followed within a millimetre.
 */
const LONGEST: number = 1 / 30;

/**
 * Tell how much way a frame has covered in another one at each second, in a movement that is laid.
 *
 * The speed is read where the movement bends and at least thirty times a second, and grows evenly from one
 * reading to the next. A bend is read on both sides, because a speed may jump there. Every part of the
 * way counts, also one that leads back.
 *
 * @returns No step where one of the frames does not exist.
 */
export function coverWay(
  { timed, movement: { pieces } }: IWorld,
  { frame, in: within }: Pick<IAutoMovieResolvedDuration.IWay, "frame" | "in">,
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<ICoveredWay> {
  const { staging, schedule: { seconds } } = timed;
  const life: IAutoMovieMotionInterval | null = lifeOfFrames(
    staging,
    seconds,
    [frame, within],
    interval,
  );
  if (life === null) return { success: true, value: [] };
  const knots: readonly number[] = secondsWithin(
    life,
    lateBends(
      [
        ...seconds,
        ...bendsOf(staging, pieces, [frame, within].flatMap(bodiesOfFrame)),
      ],
      [frame, within],
    ),
  );
  const covered: ICoveredWay.IStep[] = [];
  let metres: number = 0;
  for (const [index, end] of knots.slice(1).entries()) {
    const start: number = knots[index]!;
    const count: number = Math.ceil((end - start) / LONGEST);
    let before: number | null = null;
    for (let step: number = 0; step <= count; ++step) {
      const second: number = step === count
        ? end
        : start + (step * (end - start)) / count;
      const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        timed,
        pieces,
        [frame, within],
        second,
        step === 0 ? "right" : "left",
      );
      if (!read.success) return read;
      const [of, from] = read.value as readonly [IMoving, IMoving];
      const [x, y, z] = relativeMotion(from, of).place.rates as unknown as readonly [number, number, number];
      const speed: number = Math.sqrt(x * x + y * y + z * z);
      if (before !== null) {
        const since: number = start + ((step - 1) * (end - start)) / count;
        covered.push({ start: since, end: second, metres, speeds: [before, speed] });
        metres += ((before + speed) / 2) * (second - since);
      }
      before = speed;
    }
  }
  return { success: true, value: covered };
}

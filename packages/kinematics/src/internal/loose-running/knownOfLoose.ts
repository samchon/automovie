import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameLoose,
} from "@automovie/interface";

import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Tell from when to when a movement knows a frame on a loose part, or answer `null` when it does
 * not know it at all.
 *
 * A part that nothing runs goes with its body in its rest shape. One that a simulation moves, alone
 * or with its whole body, is known up to the first second that no run has reached yet.
 */
export function knownOfLoose(
  { staging, schedule: { seconds }, requests }: Pick<ITimed, "staging" | "schedule" | "requests">,
  { runs }: Pick<IMovement, "runs">,
  frame: IAutoMovieResolvedFrameLoose,
): IAutoMovieMotionInterval | null {
  const { body, site } = frame;
  const { loose } = staging.bodies[body]!.rig.sites[site]!;
  const life: IAutoMovieMotionInterval | null = lifeOfFrames(
    staging,
    seconds,
    [frame],
    { start: seconds[0]!, end: seconds[1]! },
  );
  if (life === null) return null;
  let { end } = life;
  for (const { part, from, to } of requests.flatMap(({ members }) => members)) {
    if (
      part.body !== body ||
      part.link !== null ||
      (part.loose !== null &&
      part.loose !== loose)
    )
      continue;
    const [start, until]: readonly [number, number] = [
      seconds[from]!,
      seconds[to]!,
    ];
    // A moment that never comes begins no run.
    if (Number.isNaN(start)) continue;
    const reached: number = Math.max(start, ...runs.flatMap(({ run }) => {
      const isMoved: boolean = part.loose === null
        ? run.pieces.some((one) => one.body === body)
        : run.loose.some((one) => one.body === body && one.parts.some((
          stored,
        ) => stored.part === loose));
      return isMoved && !(run.interval.start >= until) ? [run.interval.end] : [];
    }));
    if (!(reached >= until)) end = Math.min(end, reached);
  }
  return end > life.start ? { start: life.start, end } : null;
}

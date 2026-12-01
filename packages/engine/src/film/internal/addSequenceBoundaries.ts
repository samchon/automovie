import type { ISequence } from "./ISequence";

/*
 * Add every key boundary inside the shot, repeating a looping sequence.
 */
export function addSequenceBoundaries(
  result: Set<number>,
  shotDuration: number,
  sequence: ISequence,
): void {
  if (sequence.duration <= 0)
    throw new Error(
      "camera clearance cannot sample a motion sequence without a positive duration",
    );
  const cycles: number = sequence.loop
    ? Math.ceil(shotDuration / sequence.duration)
    : 1;
  if (cycles < 0)
    throw new Error(
      "camera clearance cannot enumerate a motion sequence whose cycle count is not a non-negative safe integer",
    );
  for (let cycle: number = 0; cycle < cycles; cycle++)
    for (const time of sequence.times) {
      const absolute: number = cycle * sequence.duration + time;
      if (absolute > 0 && absolute < shotDuration) result.add(absolute);
    }
}

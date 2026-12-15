import type { IAutoMovieCoreMotionChainWave } from "../../motion/evaluation/IAutoMovieCoreMotionChainWave";

/** The turns of a chain that bends nothing: zero at each of its joints. */
export function straightTurns(
  joints: number,
): IAutoMovieCoreMotionChainWave.ITurn[] {
  return Array.from(
    { length: joints },
    (): IAutoMovieCoreMotionChainWave.ITurn => ({ minimum: 0, maximum: 0 }),
  );
}

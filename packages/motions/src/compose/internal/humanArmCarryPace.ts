import type { IAutoMovieMotionHumanArmCarry } from "@automovie/interface";

/*
 * The law's own speed bound over a group of carries: at each second the
 * fastest any of them declares (`ICarry.pace`); none where no carry declares
 * one, and the planner reads its reach pace.
 * Parameter carries: The carries planned together.
 * Returns: The bound, metres per second by the action's seconds, or
 * undefined.
 */
export function humanArmCarryPace(
  carries: readonly IAutoMovieMotionHumanArmCarry.ICarry[],
): ((seconds: number) => number) | undefined {
  const declared: IAutoMovieMotionHumanArmCarry.ICarry[] = carries.filter(
    (c: IAutoMovieMotionHumanArmCarry.ICarry): boolean =>
      c.pace !== undefined,
  );
  if (declared.length === 0) return undefined;
  return (seconds: number): number =>
    Math.max(
      ...declared.map((c: IAutoMovieMotionHumanArmCarry.ICarry): number =>
        c.pace!(seconds),
      ),
    );
}

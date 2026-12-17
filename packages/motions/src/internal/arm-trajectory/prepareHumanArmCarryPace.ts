import type { IAutoMovieMotionHumanArmCarry } from "@automovie/interface";

/**
 * The law's own speed bound over a group of carries: at each time the
 * fastest any of them declares (`ICarry.pace`); none where no carry declares
 * one, and the planner reads its reach pace.
 * Parameter carries: The carries planned together.
 * Returns: The bound, metres per second by the action's seconds, or
 * undefined.
 */
export function prepareHumanArmCarryPace(
  carries: readonly Pick<IAutoMovieMotionHumanArmCarry.ICarry, "pace">[],
): ((t: number) => number) | undefined {
  const paces: ((t: number) => number)[] = carries.flatMap(
    (
      c: Pick<IAutoMovieMotionHumanArmCarry.ICarry, "pace">,
    ): ((
      t: number,
    ) => number)[] =>
      c.pace === undefined ? [] : [c.pace],
  );
  if (paces.length === 0) return undefined;
  return (t: number): number =>
    Math.max(...paces.map((pace: (t: number) => number): number => pace(t)));
}

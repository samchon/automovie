import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/*
 * The values an arms' plan reads its goals' families at
 * (`IAutoMovieHumanLimbGoal.IFamily`), chosen by the plan's own admission of
 * its course and by nothing else: every family at its axes' preferred ends
 * where that is admitted; otherwise, family by family and axis by axis in
 * their order, the value nearest the axis's preferred end at which the course
 * is admitted, the axes before it kept and those after it at their preferred
 * ends. An axis is bracketed coarse to fine: its far end is read first (both
 * far ends of a symmetric axis), and an axis not admitted there leaves its
 * preferred end; one admitted there is bisected between its preferred end and
 * that far end to its own resolution, the admitted side kept, which reads the
 * axis as admitting once it admits on the way to its far end; of a symmetric
 * axis's two sides the nearer admitted value is taken.
 * Where no axis admits, every family keeps its preferred ends, and the plan
 * refuses as it would the goals alone.
 * Parameter families: The families, by key, in the order they are chosen.
 * Parameter admits: Whether the plan admits its course with the families read
 * at the values given.
 * Returns: The values, by key.
 */
export function motionHumanArmPlannedChoice(
  families: ReadonlyMap<string, IAutoMovieHumanLimbGoal.IFamily>,
  admits: (choice: ReadonlyMap<string, readonly number[]>) => boolean,
): Map<string, number[]> {
  const choice: Map<string, number[]> = new Map();
  for (const [key, family] of families)
    choice.set(
      key,
      family.axes.map(
        (axis: IAutoMovieHumanLimbGoal.IAxis): number => axis.from,
      ),
    );
  if (admits(choice)) return choice;
  for (const [key, family] of families)
    for (let i: number = 0; i < family.axes.length; ++i) {
      const axis: IAutoMovieHumanLimbGoal.IAxis = family.axes[i]!;
      const values: number[] = choice.get(key)!;
      function at(value: number): Map<string, number[]> {
        const trial: Map<string, number[]> = new Map(choice);
        trial.set(
          key,
          values.map((v: number, j: number): number => (j === i ? value : v)),
        );
        return trial;
      }
      // A symmetric axis is bracketed on both sides of its preferred value,
      // the side toward `to` first, and the nearer admitted value kept.
      const ends: number[] =
        axis.symmetric === true
          ? [axis.to, 2 * axis.from - axis.to]
          : [axis.to];
      let best: number | undefined;
      for (const end of ends) {
        if (!admits(at(end))) continue;
        let refused: number = axis.from;
        let admitted: number = end;
        while (Math.abs(admitted - refused) > axis.resolution) {
          const middle: number = (refused + admitted) / 2;
          if (admits(at(middle))) admitted = middle;
          else refused = middle;
        }
        if (
          best === undefined ||
          Math.abs(admitted - axis.from) < Math.abs(best - axis.from)
        )
          best = admitted;
      }
      if (best !== undefined) return at(best);
    }
  return choice;
}

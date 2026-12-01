import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/*
 * The values an arms' plan reads its goals' families at
 * (`IAutoMovieHumanLimbGoal.IFamily`), chosen by the plan's own admission of
 * its trajectory and by nothing else: every family at its axes' preferred ends
 * where that is admitted; otherwise, family by family and axis by axis in
 * their order, a value near the axis's preferred end at which the trajectory is
 * admitted, the axes before it kept and those after it at their preferred
 * ends. Where no axis admits, every family keeps its preferred ends, and the
 * plan refuses as it would the goals alone.
 *
 * A discrete axis (`IAxis.IValues`) is read value by value in its order, with
 * no bisection. A range is searched coarse to fine, nearest first: its far end, then the
 * points halving the band, then quartering it, and so on, each level's new
 * points in order of their distance from the preferred end (both sides of a
 * symmetric axis, the side toward `to` first at equal distance, and a periodic
 * axis's two far ends read once), until a level's spacing is finer than the
 * axis's own resolution. The first admitted point is bisected against its
 * neighbour on the preferred side, which the coarser levels and the nearer
 * points of its own have refused, down to that resolution, the admitted side
 * kept. A band admitted only away from its ends is found at the level that
 * first falls inside it. The value is the admitted one nearest the preferred
 * value where admission grows away from it; a nearer band lying wholly
 * between two points of the level that first admits goes unread
 * (`IAutoMovieHumanLimbGoal.IFamily`). The cost is the lays read, at most the
 * band over its resolution and usually a few; `lays` counts them.
 * Parameter families: The families, by key, in the order they are chosen.
 * Parameter admits: Whether the plan admits its trajectory with the families read
 * at the values given.
 * Returns: The values, by key, and the lays read.
 */
export function motionHumanArmPlannedChoice(
  families: ReadonlyMap<string, IAutoMovieHumanLimbGoal.IFamily>,
  admits: (choice: ReadonlyMap<string, readonly number[]>) => boolean,
): motionHumanArmPlannedChoice.IChoice {
  let lays: number = 0;
  function read(choice: ReadonlyMap<string, readonly number[]>): boolean {
    ++lays;
    return admits(choice);
  }
  const choice: Map<string, number[]> = new Map();
  for (const [key, family] of families)
    choice.set(key, family.axes.map(preferredOf));
  if (read(choice)) return { values: choice, lays };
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
      const found: number | undefined = search(axis, (value: number): boolean =>
        read(at(value)),
      );
      if (found !== undefined) return { values: at(found), lays };
    }
  return { values: choice, lays };
}

/*
 * Companion types of `motionHumanArmPlannedChoice`.
 */
export namespace motionHumanArmPlannedChoice {
  /*
   * A choice of the families' values.
   */
  export interface IChoice {
    /*
     * The values, by the families' keys.
     */
    values: Map<string, number[]>;

    /*
     * How many traces the choice read.
     */
    lays: number;
  }

  /*
   * The admitted value of one axis nearest its preferred end, by the same
   * coarse-to-fine nearest-first search the families are chosen by (`search`),
   * for a law's own one-axis choice judged by its own admission (a stored
   * item's depth in the hand, judged by the grip's contacts). The preferred
   * value itself is not read: the caller reads it first.
   * Parameter axis: The axis.
   * Parameter admits: Whether a value is admitted.
   * Returns: The value; none where no value is admitted.
   */
  export const axis: typeof search = search;

  /*
   * Every family at its axes' preferred values: the choice the search reads
   * first.
   * Parameter families: The families, by key.
   * Returns: The values, by key.
   */
  export function preferred(
    families: ReadonlyMap<string, IAutoMovieHumanLimbGoal.IFamily>,
  ): Map<string, number[]> {
    return new Map(
      [...families].map(
        ([key, family]: [string, IAutoMovieHumanLimbGoal.IFamily]): [
          string,
          number[],
        ] => [key, family.axes.map(preferredOf)],
      ),
    );
  }
}

/*
 * An axis's preferred value: a range's `from`, a discrete axis's first value.
 */
function preferredOf(axis: IAutoMovieHumanLimbGoal.IAxis): number {
  return "values" in axis ? axis.values[0]! : axis.from;
}

/*
 * The admitted value of one axis nearest its preferred end: a discrete axis's
 * values in their order after the preferred one, which was read with every
 * axis at its preferred value; a range's found coarse to fine and refined to
 * its resolution. None where no value admits.
 */
function search(
  axis: IAutoMovieHumanLimbGoal.IAxis,
  admits: (value: number) => boolean,
): number | undefined {
  if ("values" in axis) {
    for (const value of axis.values.slice(1)) if (admits(value)) return value;
    return undefined;
  }
  const span: number = axis.to - axis.from;
  const signs: number[] = axis.symmetric === true ? [1, -1] : [1];
  for (let level: number = 0; ; ++level) {
    const step: number = Math.abs(span) / 2 ** level;
    if (level > 0 && step < axis.resolution) return undefined;
    // This level's new points: the odd multiples of the step (the far end
    // alone at the first level), nearest the preferred end first.
    const offsets: number[] = [];
    if (level === 0) offsets.push(1);
    else
      for (let k: number = 1; k < 2 ** level; k += 2)
        offsets.push(k / 2 ** level);
    for (const share of offsets)
      for (const sign of signs) {
        // A periodic axis's two far ends are one value, read once.
        if (level === 0 && sign < 0 && axis.periodic === true) continue;
        const value: number = axis.from + sign * share * span;
        if (!admits(value)) continue;
        // Its neighbour on the preferred side was refused (or is the
        // preferred end itself): bisect between the two.
        let refused: number =
          axis.from + sign * (share - 1 / 2 ** level) * span;
        let admitted: number = value;
        while (Math.abs(admitted - refused) > axis.resolution) {
          const middle: number = (refused + admitted) / 2;
          if (admits(middle)) admitted = middle;
          else refused = middle;
        }
        return admitted;
      }
  }
}

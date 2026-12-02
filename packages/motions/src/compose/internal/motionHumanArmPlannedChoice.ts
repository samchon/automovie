import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";
import type { IHumanArmPlannedChoice } from "./IHumanArmPlannedChoice";
import { preferHumanArmPlannedAxis } from "./preferHumanArmPlannedAxis";
import {
  type IHumanArmPlannedAxisFound,
  searchHumanArmPlannedAxis,
} from "./searchHumanArmPlannedAxis";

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
 * Parameter families: The families, in the order they are chosen.
 * Parameter admits: What the plan reads of its trajectory with the families read
 * at the values given, when it admits it; none when it does not.
 * Parameter preferred: What the plan read at every family's preferred values,
 * when it has read them before the choice: `admitted` is its reading when it
 * admits them, none when it does not. Absent, the choice reads them.
 * Returns: Each family's values, the reading the plan admitted them with and the
 * lays read.
 */
export function motionHumanArmPlannedChoice<Trial>(
  families: readonly IAutoMovieHumanLimbGoal.IFamily[],
  admits: (choice: readonly (readonly number[])[]) => Trial | undefined,
  preferred?: { admitted: Trial | undefined },
): IHumanArmPlannedChoice<Trial> {
  const choice: number[][] = families.map(
    (family: IAutoMovieHumanLimbGoal.IFamily): number[] =>
      family.axes.map(preferHumanArmPlannedAxis),
  );
  const first: Trial | undefined =
    preferred === undefined ? admits(choice) : preferred.admitted;
  if (first !== undefined) return { values: choice, trial: first, lays: 1 };
  let lays: number = 1;
  for (const [place, family] of families.entries())
    for (const [i, axis] of family.axes.entries()) {
      const at: (value: number) => number[][] = prepareChoiceAt(
        choice,
        place,
        i,
      );
      // The search returns the value of its last admission: a discrete axis
      // returns at the call that admits; a range returns `admitted`, which is
      // the first admitted point and then each bisected middle that admitted,
      // and a refused middle leaves it as it was. So the reading of the last
      // call that admitted is the reading at `found.value`.
      let kept: Trial | undefined;
      const found: IHumanArmPlannedAxisFound = searchHumanArmPlannedAxis(
        axis,
        (value: number): boolean => {
          const admitted: Trial | undefined = admits(at(value));
          if (admitted === undefined) return false;
          kept = admitted;
          return true;
        },
      );
      lays += found.lays;
      if (found.value !== undefined)
        return { values: at(found.value), trial: kept, lays };
    }
  return { values: choice, trial: undefined, lays };
}

/*
 * A choice with one axis of one family at another value.
 */
function prepareChoiceAt(
  choice: readonly number[][],
  place: number,
  axis: number,
): (value: number) => number[][] {
  return (value: number): number[][] =>
    choice.map((kept: number[], one: number): number[] =>
      one === place
        ? kept.map((v: number, j: number): number => (j === axis ? value : v))
        : kept,
    );
}

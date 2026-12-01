import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";
import type { IHumanArmPlannedChoice } from "./IHumanArmPlannedChoice";
import { preferHumanArmPlannedAxis } from "./preferHumanArmPlannedAxis";
import { searchHumanArmPlannedAxis } from "./searchHumanArmPlannedAxis";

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
 * Parameter admits: Whether the plan admits its trajectory with the families read
 * at the values given.
 * Returns: Each family's values and the lays read.
 */
export function motionHumanArmPlannedChoice(
  families: readonly IAutoMovieHumanLimbGoal.IFamily[],
  admits: (choice: readonly (readonly number[])[]) => boolean,
): IHumanArmPlannedChoice {
  let lays: number = 0;
  function read(choice: readonly (readonly number[])[]): boolean {
    ++lays;
    return admits(choice);
  }
  const choice: number[][] = families.map(
    (family: IAutoMovieHumanLimbGoal.IFamily): number[] =>
      family.axes.map(preferHumanArmPlannedAxis),
  );
  if (read(choice)) return { values: choice, lays };
  for (const [place, family] of families.entries())
    for (let i: number = 0; i < family.axes.length; ++i) {
      const axis: IAutoMovieHumanLimbGoal.IAxis = family.axes[i]!;
      const values: number[] = choice[place]!;
      function at(value: number): number[][] {
        return choice.map((kept: number[], one: number): number[] =>
          one === place
            ? values.map((v: number, j: number): number =>
                j === i ? value : v,
              )
            : kept,
        );
      }
      const found: number | undefined = searchHumanArmPlannedAxis(
        axis,
        (value: number): boolean => read(at(value)),
      );
      if (found !== undefined) return { values: at(found), lays };
    }
  return { values: choice, lays };
}

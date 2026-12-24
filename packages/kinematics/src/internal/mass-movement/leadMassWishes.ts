import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelWish } from "./ILevelWish";
import type { IMovedMass } from "./IMovedMass";
import { readMassPlace } from "./readMassPlace";

/**
 * Share a wish along a direction that leans between the height and the level movement.
 *
 * The height is found first and by itself, so it cannot know how much of such a wish it has to
 * bring. The movement without these wishes tells it: the nearest place on what is wanted lies
 * straight beside the place where the mass would be, and its height leads the mass. The level
 * movement then meets the wish at whatever height there is. Where what bears the mass does not
 * let it go so far aside, the height takes what is left.
 *
 * Where no wish leans the groups are moved once.
 *
 * @param move Moves the groups with their wishes as they are.
 */
export function leadMassWishes(
  groups: readonly ILevelGroup[],
  tolerance: number,
  move: (groups: readonly ILevelGroup[]) => readonly IMovedMass[],
): readonly IMovedMass[] {
  if (!groups.some(({ wishes }) => wishes.some(leans))) return move(groups);
  const change = (
    from: readonly ILevelGroup[],
    to: (wish: ILevelWish, group: number) => ILevelWish,
  ): readonly ILevelGroup[] =>
    from.map((group, index) => ({
      ...group,
      wishes: group.wishes.map((wish) => (leans(wish) ? to(wish, index) : wish)),
    }));

  // The height that a movement needs at the second of a wish, with the whole of what is left or with its own share.
  const lead = (moved: readonly IMovedMass[], isWhole: boolean) => (
    wish: ILevelWish,
    group: number,
  ): ILevelWish => {
    const place: Vector = groups[group]!.set.enter(
      readMassPlace(moved[group]!.movement.masses, wish.second),
    );
    const [shared, steep]: readonly number[] = [
      wish.lines.reduce(
        (sum, line) => sum + line.y * (line.value - V.dot(line, place)),
        0,
      ),
      wish.lines.reduce((sum, { y }) => sum + y * y, 0),
    ];
    return { ...wish, lead: place.y + (isWhole ? shared! / steep! : shared!) };
  };
  const missedBy = (moved: readonly IMovedMass[]): number => Math.max(...groups.flatMap((
    { wishes },
    group,
  ) =>
    wishes.flatMap((wish, index) => (leans(wish) ? [moved[group]!.movement.missed[index]!] : []))));

  let led: readonly ILevelGroup[] = change(
    groups,
    lead(move(change(groups, (wish) => ({ ...wish, lines: [] }))), false),
  );
  let best: readonly IMovedMass[] = move(led);
  let missed: number = missedBy(best);
  for (let round: number = 0; round < ROUNDS && missed > tolerance; ++round) {
    led = change(led, lead(best, true));
    const next: readonly IMovedMass[] = move(led);
    const own: number = missedBy(next);
    const isSlow: boolean = !(own <= missed / 2);
    if (own < missed) [best, missed] = [next, own];
    if (isSlow) break;
  }
  return best;
}

/** Movements that are sought at most after the first one that is led. Each has to halve what is missed. */
const ROUNDS: number = 4;

/** Whether height and level movement have to meet a wish together. */
function leans({ lines }: ILevelWish): boolean {
  return lines.some(({ y }) => y !== 0);
}

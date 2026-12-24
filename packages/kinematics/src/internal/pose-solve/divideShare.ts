/**
 * Read a common change from the parts that divide it.
 *
 * Every part goes from its near value by its share of the change and stops at its range,
 * and the others go on. The part whose range ends last on the side of the change has never
 * stopped before the others, so its value tells the change alone.
 */
export function divideShare(parts: readonly ISharePart[]): ISharedTurn {
  const room = (
    { near, least, most, share }: ISharePart,
    side: 1 | -1,
  ): number => (side > 0 ? most - near : near - least) /
    share;
  const last = (side: 1 | -1): number =>
    parts.reduce(
      (best: number, part: ISharePart, index: number): number => (room(part, side) > room(parts[best]!, side)
        ? index
        : best),
      0,
    );
  const turned = (index: number): number => (parts[index]!.value -
    parts[index]!.near) /
    parts[index]!.share;
  const above: number = last(1);
  if (turned(above) > 0) return { lead: above, turn: turned(above) };
  const below: number = last(-1);
  return { lead: below, turn: Math.min(turned(below), 0) };
}

/** One part of a turn or length that several coordinates divide. */
interface ISharePart {
  /** Its value. */
  readonly value: number;

  /** Its value where the common change is 0. */
  readonly near: number;

  /** Its range. */
  readonly least: number;
  readonly most: number;

  /** Its part of the common change, above 0. */
  readonly share: number;
}

/** How far a shared turn has gone. */
interface ISharedTurn {
  /** The part that still moves when all others stand at their ranges. */
  readonly lead: number;

  /** The common change. Each part changes by its share of it, until its range ends. */
  readonly turn: number;
}

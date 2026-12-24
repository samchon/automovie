import { restsDead } from "./restsDead";

/**
 * Follow one joint of a closed loop over the range of the other one, from rest to both ends.
 *
 * Newton's method finds the followed joint in small steps, each from where the one before
 * points, so it stays on the side on which it rests. A step is halved while the search does
 * not close in, the joint goes farther than `most`, or the straight way between the two rows
 * leaves the loop open by more than `within`.
 *
 * @returns Places of the driving and of the followed joint, the driving one's rising.
 */
export function closureRows(loop: IClosure): readonly IClosure.Row[] {
  const { miss, ends, within, met, most, probe } = loop;
  if (restsDead(loop)) dead(0);
  const rows: IClosure.Row[] = [];
  for (const [side, end] of ends.entries()) {
    const way: IClosure.Row[] = [[0, 0]];
    for (let i: number = 1; end && i <= STEPS; ++i) go(way, end * (i / STEPS), HALVINGS);
    if (side) rows.push(...way.slice(1));
    else rows.push(...way.reverse());
  }
  return rows;

  function go(way: IClosure.Row[], to: number, halvings: number): void {
    const [from, start] = way.at(-1)!;
    const last: IClosure.Row | undefined = way.at(-2);
    const rate: number = last ? (start - last[1]) / (from - last[0]) : 0;
    const found: number | null = settle(to, start + rate * (to - from));
    if (found !== null && Math.abs(found - start) <= most && [0.25, 0.5, 0.75].every((part) =>
      Math.abs(miss(from + part * (to - from), start + part * (found - start))) <= within)) {
      way.push([to, found]);
      return;
    }
    if (!halvings) dead(from);
    go(way, from + (to - from) / 2, halvings - 1);
    go(way, to, halvings - 1);
  }

  /** Where the followed joint closes the loop, or null where the search does not close in. */
  function settle(driver: number, near: number): number | null {
    let followed: number = near;
    let wrong: number = miss(driver, followed);
    for (let step: number = 0; wrong && step < STEPS; ++step) {
      const slope: number = (miss(driver, followed + probe) - miss(driver, followed - probe)) / (2 * probe);
      const next: number = followed - wrong / slope;
      const left: number = miss(driver, next);
      if (!(Math.abs(left) < Math.abs(wrong))) break;
      followed = next;
      wrong = left;
    }
    return Math.abs(wrong) <= met ? followed : null;
  }

  function dead(at: number): never {
    throw new RangeError(`${loop.driver} cannot lead ${loop.followed} beyond ${at}, where the two stand at a dead centre or out of reach`);
  }
}

/** What closes a loop of two joints, and how closely it is followed. Travels are in the unit of each joint. */
export interface IClosure {
  /** Name of the joint whose range is followed. */
  readonly driver: string;

  /** Name of the joint that is followed. */
  readonly followed: string;

  /** How far the loop is open, metres, where both joints are given. At rest it is closed. */
  readonly miss: (driver: number, followed: number) => number;

  /** Both ends of the driving joint, the first one at or below 0 and the last one at or above it. */
  readonly ends: readonly [number, number];

  /** How far the loop may be open between two rows, metres. */
  readonly within: number;

  /** How far it may be open at a row, which is rounding alone, metres. */
  readonly met: number;

  /** The farthest that the followed joint goes between two rows. */
  readonly most: number;

  /** A small travel of a joint, over which the change of the distance is read. */
  readonly probe: number;
}
export namespace IClosure {
  /** Places of the driving and of the followed joint. */
  export type Row = readonly [driver: number, followed: number];
}

/** Steps from rest to one end, and at most of the search in each. */
const STEPS: number = 32;

/** How often a step is halved before its start counts as a dead centre. */
const HALVINGS: number = 40;

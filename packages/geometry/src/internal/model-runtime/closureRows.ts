import { restsDead } from "./restsDead";

/**
 * Follow one joint of a closed loop over the range of the other one, from rest to both ends.
 *
 * Newton's method finds the followed joint in small steps, each from where the one before
 * points, so it stays on the side on which it rests. A step is halved while the search does
 * not close in, the joint goes farther than `most`, or the straight way between the two rows
 * leaves the loop open by more than `within`. Where no small step closes in either, the
 * loop stands at a dead centre or out of reach, and the rows of that side end.
 */
export function closureRows(loop: IClosure): IClosure.IResult {
  const { miss, ends, within, met, most, probe } = loop;
  if (restsDead(loop)) return { rows: [[0, 0]], stops: [0] };
  const rows: IClosure.Row[] = [];
  const stops: number[] = [];
  for (const [side, end] of ends.entries()) {
    const way: IClosure.Row[] = [[0, 0]];
    let on: boolean = true;
    for (let i: number = 1; on && end && i <= STEPS; ++i) on = go(way, end * (i / STEPS), HALVINGS);
    if (!on) stops.push(way.at(-1)![0]);
    if (side) rows.push(...way.slice(1));
    else rows.push(...way.reverse());
  }
  return { rows, stops };

  /** Go on to a place, and tell whether the loop could be closed as far as that. */
  function go(way: IClosure.Row[], to: number, halvings: number): boolean {
    const [from, start] = way.at(-1)!;
    const last: IClosure.Row | undefined = way.at(-2);
    const rate: number = last ? (start - last[1]) / (from - last[0]) : 0;
    const found: number | null = settle(to, start + rate * (to - from));
    if (found !== null && Math.abs(found - start) <= most && [0.25, 0.5, 0.75].every((part) =>
      Math.abs(miss(from + part * (to - from), start + part * (found - start))) <= within)) {
      way.push([to, found]);
      return true;
    }
    return halvings > 0 && go(way, from + (to - from) / 2, halvings - 1) && go(way, to, halvings - 1);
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
}

/** What closes a loop of two joints, and how closely it is followed. Travels are in the unit of each joint. */
export interface IClosure {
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

  /** How far a loop can be followed. */
  export interface IResult {
    /** The rows, the driving joint's places rising, with rest among them. */
    readonly rows: readonly Row[];

    /** Places of the driving joint beyond which the loop cannot be closed. */
    readonly stops: readonly number[];
  }
}

/** Steps from rest to one end, and at most of the search in each. */
const STEPS: number = 32;

/** How often a step is halved before its start counts as a dead centre. */
const HALVINGS: number = 40;

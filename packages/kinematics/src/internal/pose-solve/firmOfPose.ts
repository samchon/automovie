import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { driftPose } from "./driftPose";
import { keyRows } from "./keyRows";
import { leastValue } from "./leastValue";
import { prepareBalance } from "./prepareBalance";
import { ratePose } from "./ratePose";
import { readState } from "./readState";

/**
 * Tell how firm a pose at rest is: the least curvature of its cost along what the rows leave
 * free, with the bend of the rows counted, over the curvature of the cost alone.
 *
 * The loads of the rows bend the cost by the change of their slopes. That change is read along
 * one direction at a time, as the difference to a pose beside this one. Each direction follows
 * from the one before by the method of C. Lanczos, so the least curvature shows after few of
 * them. With as many directions as there are free ones it is exact.
 *
 * @returns `null` where nothing is free or a pair of solids presses.
 */
export function firmOfPose(
  problem: IPoseProblem,
  state: IPoseState,
  { rows, pressed, atLeast, atMost }: IPoseHold,
): number | null {
  const { freedoms, bodies } = problem;
  const { bends } = state.ease;
  const holding: readonly IPoseHold.IHeldRow[] = rows.filter(
    ({ presses }) => presses,
  );
  const free: Uint8Array = Uint8Array.from(
    pressed,
    (side: number, unknown: number): number => (side === 0 && atLeast[unknown]! + atMost[unknown]! < 2
      ? 1
      : 0),
  );
  const changes: readonly Float64Array[] = holding.map(({ change }) => change);
  const balance = prepareBalance(changes, bends, free);
  const count = (flags: Uint8Array, wanted: number): number => flags.reduce(
    (sum: number, flag: number): number => sum + (flag === wanted ? 1 : 0),
    0,
  );
  const room: number = count(free, 1) - count(balance.repeats, 0);
  if (
    room <= 0 ||
    holding.some(({ row, load }) => row !== null && row.pair >= 0 && load !== 0)
  )
    return null;
  const loaded = holding.filter(({ row, load }) => row !== null && load !== 0);
  if (loaded.length === 0) return 1;

  const names: readonly string[] = keyRows(state.rows);
  const loads: ReadonlyMap<string, number> = new Map(
    state.rows.flat().map(
      (row: IPoseRow, index: number) => [names[index]!, loaded.find((one) => one.row === row)?.load ?? 0] as const,
    ),
  );
  const pullOf = ({ rows: own }: IPoseState): Float64Array => {
    const pull: Float64Array = new Float64Array(freedoms.length);
    const keys: readonly string[] = keyRows(own);
    own.flat().forEach(({ change }: IPoseRow, index: number): void => {
      const load: number = loads.get(keys[index]!) ?? 0;
      if (load !== 0) change.forEach((share: number, unknown: number): void => {
        pull[unknown] = pull[unknown]! + load * share;
      });
    });
    return pull;
  };
  // Only the unknowns move here, so every other body stands still.
  const still: IAutoMovieResolvedPose = {
    bodies: state.pose.bodies.map(
      (one): IAutoMovieResolvedPose.IBody => (bodies.some(
        ({ body }) => body === one.body,
      )
        ? {
            ...one,
            velocity: {
              linear: { x: 0, y: 0, z: 0 },
              angular: { x: 0, y: 0, z: 0 },
            },
            rates: new Float64Array(one.values.length),
          }
        : { ...one, velocity: null, rates: null }),
    ),
  };
  const here: Float64Array = pullOf(state);
  const product = (a: Float64Array, b: Float64Array): number => a.reduce(
    (sum: number, one: number, unknown: number): number => sum + one * b[unknown]! * bends[unknown]!,
    0,
  );
  /** The part of a direction that changes no row. */
  const project = (direction: Float64Array): Float64Array => {
    const open: Float64Array = direction.map(
      (one: number, unknown: number): number => (free[unknown] === 1 ? one : 0),
    );
    const back: Float64Array = balance.pull(
      balance.load(
        Float64Array.from(changes, (change: Float64Array): number =>
          change.reduce(
            (sum: number, share: number, unknown: number): number => sum + share * open[unknown]!,
            0,
          ),
        ),
      ),
    );
    return open.map(
      (one: number, unknown: number): number => one - back[unknown]!,
    );
  };

  // Any direction will do that is not square to the one that is looked for, so its entries differ without a rule of the rig.
  let next: Float64Array = project(
    Float64Array.from(
      freedoms,
      (_: IPoseProblem.IFreedom, unknown: number): number => (1 + ((unknown * 0.6180339887498949) % 1)) / Math.sqrt(bends[unknown]!),
    ),
  );
  const found: Float64Array[] = [];
  const [diagonal, beside]: [number[], number[]] = [[], []];
  let least: number = 0;
  while (found.length < room) {
    const length: number = Math.sqrt(product(next, next));
    if (length <= NONE) break;
    if (found.length > 0) beside.push(length);
    const along: Float64Array = next.map((one: number): number => one / length);
    found.push(along);

    const scale: number = STEP /
      along.reduce((
      most: number,
      one: number,
      unknown: number,
    ): number => Math.max(most, Math.abs(one) / freedoms[unknown]!.step), 0);
    const moved = readState(
      problem,
      driftPose(
        ratePose(
          problem,
          still,
          along.map((one: number): number => scale * one),
        ),
        1,
      ),
    );
    const turned: Float64Array = pullOf(moved).map(
      (one: number, unknown: number): number => (here[unknown]! - one) / (scale * bends[unknown]!),
    );
    next = project(turned);
    diagonal.push(product(along, next));
    // Twice, because rounding would bring earlier directions back.
    for (let pass: number = 0; pass < 2; ++pass)
      for (const one of found) {
        const share: number = product(one, next);
        next =
          next.map((value: number, unknown: number): number => value - share * one[unknown]!);
      }
    const { value, last } = leastValue(diagonal, beside);
    least = value;
    if (last * Math.sqrt(product(next, next)) <= EXACT) break;
  }
  return 1 + least;
}

/** How exactly the answer is wanted. */
const EXACT: number = 0.01;

/** Greatest change of an unknown for a difference, as a part of its longest step. */
const STEP: number = 2e-4;

/** Length below which a direction is none, against one. */
const NONE: number = 1e-9;

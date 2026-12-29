import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { prepareActivity } from "../frame-moving/prepareActivity";
import { placeRolling } from "../surface-rolling/placeRolling";
import { prepareChainTies } from "./prepareChainTies";
import { prepareLeaders } from "./prepareLeaders";
import { prepareMassWriters } from "./prepareMassWriters";

/**
 * Prepare an uninterrupted group of questions over the same declarations.
 * Own the input numbers. In particular a new lock or proximity row may change
 * the partition even when a caller reuses the same arrays.
 */
export function prepareSolvePlan(order: Order): IPlan {
  let activity: ReturnType<typeof prepareActivity> | undefined;
  let source: IProps["staging"] | undefined;
  let active: Int32Array | undefined;
  let leaders: ReturnType<typeof prepareLeaders> | undefined;
  let previous: {
    readonly reads: IProps["reads"];
    readonly open: IProps["open"];
    readonly rows: Int32Array;
    readonly demand: IProps["demand"];
    readonly result: ReturnType<Order>;
  } | undefined;

  function enter(staging: IProps["staging"], statements: Int32Array): void {
    if (
      source === staging &&
      active !== undefined &&
      sameNumbers(active, statements)
    )
      return;
    source = staging;
    active = statements.slice();
    leaders = undefined;
    previous = undefined;
  }

  return {
    active: (staging, seconds, second) => {
      if (activity?.staging !== staging || activity.seconds !== seconds)
        activity = prepareActivity(staging, seconds);
      return activity.at(second);
    },
    chainTies: prepareChainTies(),
    placeRolling: placeRolling.prepare(),
    movesMass: prepareMassWriters(),
    leaders: (staging, statements) => {
      enter(staging, statements);
      return (leaders ??= prepareLeaders(staging, statements));
    },
    order: (asked) => {
      const { staging, reads, active, rows, open, demand } = asked;
      enter(staging, active);
      if (
        previous !== undefined && previous.reads === reads && previous.demand === demand &&
        sameNumbers(previous.rows, rows) && sameOpen(previous.open, open)
      )
        return previous.result;
      const result = order(asked);
      previous = result.success ? {
        reads,
        rows: rows.slice(),
        demand,
        open: open === null ? null : open.map((one) => ({ ...one, coordinates: one.coordinates.slice() })),
        result,
      } : undefined;
      return result;
    },
  };
}
type IProps = AutoMovieKinematicsSolveOrder.IProps;

type Order = typeof AutoMovieKinematicsSolveOrder.order;

/** The active declarations and the last ordering question for one span. */
interface IPlan {
  readonly active: (staging: IProps["staging"], seconds: Float64Array, second: number) => Int32Array;
  readonly chainTies: ReturnType<typeof prepareChainTies>;
  readonly placeRolling: ReturnType<typeof placeRolling.prepare>;
  readonly movesMass: ReturnType<typeof prepareMassWriters>;
  readonly leaders: typeof prepareLeaders;
  readonly order: Order;
}

function sameNumbers(a: Int32Array, b: Int32Array): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function sameOpen(a: IProps["open"], b: IProps["open"]): boolean {
  if (a === null || b === null) return a === b;
  return a.length === b.length && a.every((
    { body, root, coordinates },
    index,
  ) => {
    const other = b[index]!;
    return body === other.body && root === other.root && sameNumbers(coordinates, other.coordinates);
  });
}

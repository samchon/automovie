import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { prepareActivity } from "../frame-moving/prepareActivity";
import { askKeys } from "../statement-measuring/askKeys";
import { placeRolling } from "../surface-rolling/placeRolling";
import { prepareTargetReader } from "../target-solving/prepareTargetReader";
import { prepareChainTies } from "./prepareChainTies";
import { prepareLeaders } from "./prepareLeaders";
import { prepareMassWriters } from "./prepareMassWriters";

/**
 * Prepare an uninterrupted group of questions over the same declarations.
 * Own the input numbers. In particular a new lock or proximity row may change
 * the partition even when a caller reuses the same arrays.
 *
 * @param weigh Gives the link masses that the request has found already.
 */
export function prepareSolvePlan(
  order: Order,
  weigh?: Parameters<typeof prepareMassWriters>[0],
): IPlan {
  let activity: ReturnType<typeof prepareActivity> | undefined;
  let keyed: { seconds: Float64Array; plans: askKeys.Plans } | undefined;
  let source: IProps["staging"] | undefined;
  let active: Int32Array | undefined;
  let leaders: ReturnType<typeof prepareLeaders> | undefined;
  let previous: {
    readonly reads: IProps["reads"];
    readonly open: IProps["open"];
    readonly rows: Int32Array;
    readonly demand: IOrderDemand | undefined;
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

  const activityOf: typeof prepareActivity = (staging, seconds) => {
    if (activity?.staging !== staging || activity.seconds !== seconds)
      activity = prepareActivity(staging, seconds);
    return activity;
  };
  return {
    activity: activityOf,
    active: (staging, seconds, second) => activityOf(staging, seconds).at(second),
    keys: (resolved, statement, seconds, second, side, purpose) => {
      if (keyed?.seconds !== seconds) keyed = { seconds, plans: new Map() };
      return askKeys(resolved, statement, seconds, second, side, purpose, keyed.plans);
    },
    carriedReader: prepareTargetReader(),
    repeatReader: prepareTargetReader(),
    chainTies: prepareChainTies(),
    placeRolling: placeRolling.prepare(),
    movesMass: prepareMassWriters(weigh),
    leaders: (staging, statements) => {
      enter(staging, statements);
      return (leaders ??= prepareLeaders(staging, statements));
    },
    order: (asked) => {
      const { staging, reads, active, rows, open, demand } = asked;
      enter(staging, active);
      if (
        previous !== undefined && previous.reads === reads &&
        sameNumbers(previous.rows, rows) && sameOpen(previous.open, open) &&
        sameDemand(previous.demand, demand)
      )
        return previous.result;
      const result = order(asked);
      previous = result.success ? {
        reads,
        rows: rows.slice(),
        demand: demand && {
          unread: demand.unread.slice(),
          unknowns: demand.unknowns.map(({ unknown }) => ({
            ...unknown, coordinates: unknown.coordinates.slice(),
          })),
        },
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
  readonly activity: typeof prepareActivity;
  readonly keys: typeof askKeys;
  readonly active: (staging: IProps["staging"], seconds: Float64Array, second: number) => Int32Array;
  /** Carrying and answer reuse usually read different subsets of the same solids. */
  readonly carriedReader: ReturnType<typeof prepareTargetReader>;
  readonly repeatReader: ReturnType<typeof prepareTargetReader>;
  readonly chainTies: ReturnType<typeof prepareChainTies>;
  readonly placeRolling: ReturnType<typeof placeRolling.prepare>;
  readonly movesMass: ReturnType<typeof prepareMassWriters>;
  readonly leaders: typeof prepareLeaders;
  readonly order: Order;
}

function sameNumbers(a: Int32Array, b: Int32Array): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

/** The two parts of the demand that leaveUnread consults. */
interface IOrderDemand {
  readonly unread: Int32Array;
  readonly unknowns: NonNullable<IProps["open"]>;
}

function sameDemand(before: IOrderDemand | undefined, demand: IProps["demand"]): boolean {
  if (!before || !demand) return !before && !demand;
  return sameNumbers(before.unread, demand.unread) &&
    before.unknowns.length === demand.unknowns.length &&
    before.unknowns.every(({ body, coordinates }, i) => {
      const other = demand.unknowns[i]!.unknown;
      return body === other.body && sameNumbers(coordinates, other.coordinates);
    });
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

import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAssumedPlace,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { prepareFramePlayer } from "../motion-measuring/prepareFramePlayer";
import { walkBounds } from "../motion-measuring/walkBounds";
import { askedTime } from "./askedTime";
import { statementBodies } from "./statementBodies";
import { statementsAt } from "./statementsAt";

const DIRECTIONS: readonly (keyof IAutoMovieDirections)[] = [
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
];

/**
 * Tell which place a relation took over, once for each second from which one of its directions
 * keeps a value.
 *
 * It is read from the played motion. Where another relation states every direction between the
 * same two links at that second, the place follows from it and nobody assumed it.
 */
export function assumedPlace(
  context: IMeasureContext,
  number: number,
): readonly IAutoMovieStagingAssumedPlace[] {
  const { motion, staging } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  if (resolved.statement.type !== "relation") return [];
  const time = askedTime(context, resolved);
  if (typeof time === "string") return [];
  const [a, b]: readonly IAutoMovieResolvedFrame[] = resolved.frames;
  const named: readonly number[] = statementBodies(resolved);
  return keptSeconds(context, resolved, time.interval.start).flatMap(
    (second) => {
      const { start, end } = motion.interval;
      if (!(second >= start && second <= end)) return [];
      const holding = statementsAt(context, second).filter(
        (one) => one.number !== number,
      );
      if (
        holding.some((one) => isStated(one.resolved) && joinsSame(resolved, one.resolved))
      )
        return [];
      const placed = prepareFramePlayer(context, [a!, b!]).place(
        [a!, b!],
        second,
        second === start ? "right" : "left",
      );
      if ("type" in placed) return [];
      const isBased: boolean = holding.some(
        (one) => one.resolved.statement.type === "base" && named.includes(one.resolved.bodies[0]!),
      );
      return [
        {
          type: "place",
          from: second === start ? "start" : isBased ? "base" : "pose",
          place: AutoMovieGeometryRigidTransform.prepareRelative(placed[0]!.at)(
            placed[1]!.at,
          ),
        },
      ];
    },
  );
}

/** The seconds from which the directions of a relation keep their values, rising and each once. */
function keptSeconds(
  { schedule: { seconds } }: IMeasureContext,
  resolved: IAutoMovieResolvedStatement,
  begin: number,
): readonly number[] {
  if (resolved.statement.type !== "relation") return [];
  const walk: StatementWalk = new StatementWalk(resolved);
  walk.window();
  const found: Set<number> = new Set();
  for (const direction of DIRECTIONS) {
    const stated = resolved.statement.hold?.[direction];
    if (stated?.type === "bounded") walkBounds(walk, seconds, stated);
    else if (stated?.type === "held")
      walkBounds(walk, seconds, { least: stated.value });
    else if (stated?.type === "kept") found.add(seconds[walk.moment()]!);
    else if (stated?.type === "rested") {
      if (stated.at !== undefined) walk.moment();
      found.add(begin);
    }
  }
  return [...found].sort((a, b) => a - b);
}

/** Whether a relation states a number for every direction. */
function isStated({ statement }: IAutoMovieResolvedStatement): boolean {
  if (statement.type !== "relation") return false;
  return DIRECTIONS.every((direction) => {
    const stated = statement.hold?.[direction];
    return stated === undefined || stated.type === "held";
  });
}

/** Whether two relations join the same two links. */
function joinsSame(
  { frames: [a, b] }: IAutoMovieResolvedStatement,
  { frames: [c, d] }: IAutoMovieResolvedStatement,
): boolean {
  const same = (
    one: IAutoMovieResolvedFrame,
    other: IAutoMovieResolvedFrame,
  ): boolean => {
    const [own, beside]: readonly (IAutoMovieResolvedFrameFixed | null)[] = [
      anchorFrame(one),
      anchorFrame(other),
    ];
    return own !== null &&
      beside !== null &&
      own!.body === beside!.body &&
      own!.link === beside!.link;
  };
  return (same(a!, c!) && same(b!, d!)) || (same(a!, d!) && same(b!, c!));
}

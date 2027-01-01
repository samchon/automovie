import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigCoordinate,
  IAutoMovieStagingAssumed,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { askedTime } from "./askedTime";
import { assumedBearing } from "./assumedBearing";
import type { prepareGrowth } from "./prepareGrowth";
import { assumedPlace } from "./assumedPlace";
import { assumedPose } from "./assumedPose";
import { assumedRest } from "./assumedRest";
import type { prepareStatementsAt } from "./prepareStatementsAt";

/** The order in which the kinds are told. */
const KINDS: readonly IAutoMovieStagingAssumed["type"][] = [
  "duration",
  "costs",
  "pose",
  "rest",
  "growth",
  "start",
  "share",
  "beyond",
  "place",
  "bearing",
];

/**
 * List what the author left open at a statement and the compiler decided.
 *
 * What follows from the staging and the motion is found here. What only the finding of times, ways
 * and poses knows is taken over as it was handed on. Nothing here is a miss.
 *
 * @param handed The decisions for this statement that were handed on.
 * @param statementsAt What holds at a second, prepared once for the whole report.
 */
export function reportAssumed(
  context: IMeasureContext,
  number: number,
  reads: IAutoMovieResolvedReads,
  growth: ReturnType<typeof prepareGrowth>,
  handed: readonly IAutoMovieStagingAssumed[],
  statementsAt: ReturnType<typeof prepareStatementsAt>,
): readonly IAutoMovieStagingAssumed[] {
  const resolved: IAutoMovieResolvedStatement = context.staging.statements[number]!;
  const { type } = resolved.statement;
  const time: ReturnType<typeof askedTime> | null = type === "goal" || type === "relation" || type === "path"
    ? askedTime(context, resolved)
    : null;
  const all: readonly IAutoMovieStagingAssumed[] = [
    ...handed,
    ...(time === null ? [] : assumedPose(context, number, reads, time, statementsAt)),
    ...assumedRest(context, number, statementsAt),
    ...growth(number),
    ...(time === null ? [] : assumedPlace(context, number, time, statementsAt)),
    ...(time === null ? [] : assumedBearing(context, number, reads, time, statementsAt)),
  ];
  if (all.length < 2) return all;
  const keyed = all.map((what) => ({
    what,
    key: orderOf(context.staging, what),
  }));
  return keyed.sort((a, b) => a.key.map((one, index) => one - b.key[index]!).find((
    one,
  ) => one !== 0) ?? 0).map(
    ({ what }) => what,
  );
}

/** Kind, body and coordinate as numbers. A root stands before the coordinates of its body. */
function orderOf(
  { bodies }: IAutoMovieResolvedStaging,
  what: IAutoMovieStagingAssumed,
): readonly [number, number, number] {
  const kind: number = KINDS.indexOf(what.type);
  const bodyOf = (id: string | undefined): number => bodies.findIndex(
    (one) => one.id === id,
  );
  const coordinateOf = (
    body: number,
    { axis, of }: IAutoMovieRigCoordinate,
  ): number =>
    bodies[body]?.rig.coordinates.findIndex((one) => one.of === of && (axis === undefined || one.axis === axis)) ??
      -1;
  if (what.type === "bearing") return [kind, bodyOf(what.body), -1];
  if (what.type === "beyond") {
    const body: number = bodyOf(what.body);
    return [
      kind,
      body,
      what.coordinate === null ? -1 : coordinateOf(body, what.coordinate),
    ];
  }
  if (what.type !== "start" && what.type !== "share") return [kind, -1, -1];
  const [root] = what.roots;
  const [first] = what.coordinates;
  const body: number = bodyOf(root ?? first?.body);
  return [
    kind,
    body,
    root !== undefined || first === undefined ? -1 : coordinateOf(body, first),
  ];
}

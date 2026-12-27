import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieRigCoordinate,
  IAutoMovieStagingAssumed,
  IAutoMovieStagingReportCorrection,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { askedTime } from "./askedTime";
import { assumedBearing } from "./assumedBearing";
import { assumedGrowth } from "./assumedGrowth";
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
  corrections: readonly IAutoMovieStagingReportCorrection[],
  handed: readonly IAutoMovieStagingAssumed[],
  statementsAt: ReturnType<typeof prepareStatementsAt>,
): readonly IAutoMovieStagingAssumed[] {
  const time: ReturnType<typeof askedTime> = askedTime(
    context,
    context.staging.statements[number]!,
  );
  const all: readonly IAutoMovieStagingAssumed[] = [
    ...handed,
    ...assumedPose(context, number, reads, time, statementsAt),
    ...assumedRest(context, number, statementsAt),
    ...assumedGrowth(context, number, reads, corrections),
    ...assumedPlace(context, number, time, statementsAt),
    ...assumedBearing(context, number, reads, time, statementsAt),
  ];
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

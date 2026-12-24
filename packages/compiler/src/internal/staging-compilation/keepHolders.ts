import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IRootSection } from "./IRootSection";
import type { ITimed } from "./ITimed";
import { holderLink } from "./holderLink";
import { ledSections } from "./ledSections";
import { placeLink } from "./placeLink";
import { readPose } from "./readPose";
import { relativeTo } from "./relativeTo";
import { rootSections } from "./rootSections";

/**
 * Give a body one place at each second at which its holder changes.
 *
 * Both holds are met within their tolerances only, so the place that the one leaves and
 * the place that the other begins with differ by a little. The new hold begins at the
 * place that is there. The difference runs out until the next moment at which a statement
 * reads the body, so what is solved there keeps the exact hold. A place that nothing holds
 * keeps the difference, and so does a hold that was missed by more than its tolerance:
 * nothing glides into a hand that did not reach it.
 *
 * A base, a way or a mass that leads a root from there on is met alike. One that begins elsewhere by
 * more than the tolerance is a jump that was stated. It is played, and the writer of the motion
 * tells it.
 *
 * @param led Times in which a root has places of its own although no base states them.
 */
export function keepHolders(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  led: readonly IMovement.ILed[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging } = timed;
  const sections: readonly IRootSection[] = ledSections(
    rootSections(timed, true),
    led,
  );
  let all: readonly IAutoMovieResolvedPieces[] = pieces;
  for (const section of sections) {
    const { body, interval } = section;
    const second: number = interval.start;
    const entry: IAutoMovieResolvedPieces | undefined = all.find(
      (one) => one.body === body && one.interval.start === second,
    );
    const earlier: boolean = all.some(
      (one) => one.body === body && one.interval.end === second && one.interval.start < second,
    );
    if (entry === undefined || !earlier) continue;
    const link: { readonly body: number; readonly link: number } | null =
      entry.holder === -1
        ? { body: -1, link: -1 }
        : holderLink(staging, body, entry.holder);
    if (link === null || entry.place === null || entry.attitude === null)
      continue;

    const before: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces: all,
      second,
      side: "left",
      bodies: [body, ...(link.body === -1 ? [] : [link.body])],
    });
    if (!before.success) return before;
    const own: IAutoMovieResolvedPose.IBody | undefined = before.value.bodies.find(
      (one) => one.body === body,
    );
    if (own === undefined) continue;
    const bearer: IAutoMovieStagingResult<IAutoMovieRigidTransform> = placeLink(
      { passes, staging, pose: before.value, ...link },
    );
    if (!bearer.success) return bearer;
    const place: IAutoMovieRigidTransform = relativeTo(bearer.value, own.root);

    const offset: Float64Array = offsetOf(entry.place, entry.attitude, place);
    if (offset.every((value) => value === 0)) continue;
    const missed: boolean = isMissed(timed, section, offset);
    if (missed && typeof section.by !== "number") continue;
    const rest: boolean = section.by === "rest" || missed;
    const until: number = rest
      ? entry.interval.end
      : nextMoment(timed, section);
    const added: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = passes.foldMotion(
      {
        pieces: all,
        corrections: [
          {
            body,
            interval: { start: second, end: until },
            holder: entry.holder,
            place: runOut("place", offset.subarray(0, 3), second, until, rest),
            attitude: runOut(
              "attitude",
              offset.subarray(3),
              second,
              until,
              rest,
            ),
            coordinates: entry.coordinates.map(() => null),
            still: new Float64Array(entry.still.length),
          },
        ],
        demand: null,
        tolerance: staging.staging.tolerance,
      },
    );
    if (!added.success) return added;
    all = added.value;
  }
  return { success: true, value: all };
}

/** What the place that is there has more than the curves at their begin. */
function offsetOf(
  place: IAutoMovieStagedCurve,
  attitude: IAutoMovieStagedCurve,
  { position, rotation }: IAutoMovieRigidTransform,
): Float64Array {
  const begin: Float64Array = new Float64Array(7);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    place,
    place.times[0]!,
    "right",
    begin,
    null,
    0,
  );
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    attitude,
    attitude.times[0]!,
    "right",
    begin,
    null,
    3,
  );
  const { x, y, z, w } = rotation;
  // Of the two forms of one attitude the nearer one is the difference that is meant.
  const sign: number = x * begin[3]! + y * begin[4]! + z * begin[5]! + w * begin[6]! < 0
    ? -1
    : 1;
  const wanted: readonly number[] = [
    position.x,
    position.y,
    position.z,
    sign * x,
    sign * y,
    sign * z,
    sign * w,
  ];
  return Float64Array.from(wanted, (value, index) => value - begin[index]!);
}

function isMissed(
  { staging }: ITimed,
  { by }: IRootSection,
  offset: Float64Array,
): boolean {
  // What rests stays where it is, however far that is from where it had been let go.
  if (by === "rest") return false;
  const statement = typeof by === "number"
    ? staging.statements[by]!.statement
    : null;
  const own = statement?.type === "relation" ? statement.tolerance : undefined;
  const distance: number = own?.distance ?? staging.staging.tolerance.distance;
  const angle: number = own?.angle ?? staging.staging.tolerance.angle;
  // The four numbers of two attitudes are half of the angle between them apart.
  return (
    lengthOf(offset.subarray(0, 3)) > distance ||
      AutoMovieGeometryMath.degrees(2 * lengthOf(offset.subarray(3))) > angle
  );
}

function lengthOf(numbers: Float64Array): number {
  return Math.sqrt(numbers.reduce((sum, value) => sum + value * value, 0));
}

/** The next second behind the begin of a section at which something reads the body. */
function nextMoment(
  { staging, reads, schedule }: ITimed,
  { body, interval }: IRootSection,
): number {
  let next: number = interval.end;
  for (const statement of reads.bodies[body]!.root) {
    const { from, to, moments } = staging.statements[statement]!;
    for (const moment of [from, to, ...moments]) {
      if (moment < 0) continue;
      const second: number = schedule.seconds[moment]!;
      if (interval.start < second && second < next) next = second;
    }
  }
  return next;
}

function runOut(
  kind: "place" | "attitude",
  offset: Float64Array,
  start: number,
  end: number,
  stays: boolean,
): IAutoMovieStagedCurve {
  const coefficients: Float64Array = new Float64Array(4 * offset.length);
  offset.forEach((value, component): void => {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * component,
      end - start,
      value,
      0,
      stays ? value : 0,
      0,
    );
  });
  return {
    kind,
    width: kind === "place" ? 3 : 4,
    times: Float64Array.of(start, end),
    coefficients,
  };
}

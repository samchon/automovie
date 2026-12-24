import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IRootSection } from "./IRootSection";
import type { ITimed } from "./ITimed";
import { brakeCurve } from "./brakeCurve";
import { chainCurves } from "./chainCurves";
import { findLed } from "./findLed";
import { nextReadOf } from "./nextReadOf";
import { nextSecond } from "./nextSecond";
import { rootSections } from "./rootSections";
import { standCurve } from "./standCurve";

/**
 * Let what was solved before a leg run out behind its begin.
 *
 * A finished correction ends at the second with a value and a rate, and what the leg states begins
 * without it. So it runs out until something reads the body again, and what is solved there finds
 * nothing of it.
 *
 * A root that nothing gives a place from there on brakes and stays where it has come to, its
 * correction with it. One that rolls goes on as it rolls, and only its correction stays. One that its
 * mass leads sets off from the place that is played, and one whose holder changes gets its place from
 * there, so neither needs anything here.
 *
 * @param finished The finished movement in the numbers of the leg.
 * @param bodies Numbers of the bodies that begin in it.
 * @returns Further corrections, each from the second on.
 */
export function runOut(
  timed: ITimed,
  { corrections, raised, pieces }: Pick<IMovement, "corrections" | "raised" | "pieces">,
  bodies: ReadonlySet<number>,
  second: number,
): readonly IAutoMovieResolvedPieces[] {
  const { staging, reads, schedule } = timed;
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const led: readonly IMovement.ILed[] = findLed(timed);
  const added: IAutoMovieResolvedPieces[] = [];
  const isIn = (times: readonly IMovement.ILed[], body: number): boolean =>
    times.some(
      ({ body: own, interval }) => own === body && interval.start <= second && second < interval.end,
    );
  for (const body of bodies) {
    const { rig, to } = staging.bodies[body]!;
    const end: number = schedule.seconds[to]!;
    const last: IAutoMovieResolvedPieces | undefined = pieces.find(
      (one) => one.body === body && one.interval.end === second,
    );
    // One that begins at the second or behind it has nothing that could run out.
    if (last === undefined || end <= second) continue;
    const ended: readonly IAutoMovieResolvedPieces[] = [...corrections, ...raised].filter(
      (one) => one.body === body && one.interval.end === second,
    );
    const until: number = nextReadOf(
      { staging, reads, schedule },
      body,
      second,
      end,
    );
    const none: readonly null[] = rig.coordinates.map(() => null);

    const joints: readonly (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
      (_, coordinate) =>
        fade(
          "scalar",
          sumOf(
            1,
            ended.map((one) => one.coordinates[coordinate]!),
            second,
          ),
          second,
          until,
        ),
    );
    if (joints.some((one) => one !== null))
      added.push({
        body, interval: { start: second, end: until }, holder: last.holder, place: null, attitude: null,
        coordinates: joints, still: new Float64Array(rig.coordinates.length),
      });

    const section: IRootSection | undefined = sections.find(
      ({ body: own, interval }) => own === body && interval.start <= second && second < interval.end,
    );
    if (
      section === undefined ||
      section.holder !== last.holder ||
      last.place === null ||
      last.attitude === null
    )
      continue;
    const { end: over } = section.interval;
    if (section.by === "rest") {
      if (isIn(led, body)) continue;
      const [place, attitude] = (["place", "attitude"] as const).map(
        (kind): IAutoMovieStagedCurve => {
          const { values } = sumOf(
            kind === "place" ? 3 : 4,
            ended.map((one) => one[kind]),
            second,
          );
          if (isIn(timed.rolling.led, body))
            return standCurve(kind, values, { start: second, end: over });
          const braked: IAutoMovieStagedCurve | null = brakeCurve({
            curve: last[kind]!,
            second,
            from: values,
            until: over,
            soon: nextSecond(schedule, second),
            sharpest: null,
          });
          if (braked === null)
            return standCurve(kind, values, { start: second, end: over });
          const at: number = braked.times[1]!;
          const rest: Float64Array = new Float64Array(values.length);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(
            braked,
            at,
            "left",
            rest,
          );
          return at < over
            ? chainCurves([
                braked,
                standCurve(kind, rest, { start: at, end: over }),
              ])
            : braked;
        },
      ) as [IAutoMovieStagedCurve, IAutoMovieStagedCurve];
      if (
        [place, attitude].every(({ coefficients }) => coefficients.every((
        one,
      ) => one === 0))
      )
        continue;
      added.push({
        body,
        interval: { start: second, end: over },
        holder: last.holder,
        place,
        attitude,
        coordinates: none,
        still: new Float64Array(none.length),
      });
      continue;
    }
    const gone: number = Math.min(until, over);
    const place: IAutoMovieStagedCurve | null = fade(
      "place",
      sumOf(
        3,
        ended.map((one) => one.place),
        second,
      ),
      second,
      gone,
    );
    const attitude: IAutoMovieStagedCurve | null = fade(
      "attitude",
      sumOf(
        4,
        ended.map((one) => one.attitude),
        second,
      ),
      second,
      gone,
    );
    if (place === null && attitude === null) continue;
    const interval = { start: second, end: gone };
    added.push({
      body,
      interval,
      holder: last.holder,
      coordinates: none,
      still: new Float64Array(none.length),
      place: place ?? standCurve("place", [0, 0, 0], interval),
      attitude: attitude ?? standCurve("attitude", [0, 0, 0, 0], interval),
    });
  }
  return added;
}

/** Numbers with their rates. */
interface IMoving {
  readonly values: Float64Array;
  readonly rates: Float64Array;
}

/** What some corrections add together at the second at which they end. */
function sumOf(
  width: number,
  curves: readonly (IAutoMovieStagedCurve | null)[],
  second: number,
): IMoving {
  const [values, rates]: readonly [Float64Array, Float64Array] = [
    new Float64Array(width),
    new Float64Array(width),
  ];
  const [value, rate]: readonly [Float64Array, Float64Array] = [
    new Float64Array(width),
    new Float64Array(width),
  ];
  for (const curve of curves) {
    if (curve === null) continue;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      "left",
      value,
      rate,
      0,
    );
    for (let c: number = 0; c < width; ++c) {
      values[c]! += value[c]!;
      rates[c]! += rate[c]!;
    }
  }
  return { values, rates };
}

/** Lead numbers to nothing, in value and in rate, or `null` when there is nothing. */
function fade(
  kind: IAutoMovieStagedCurve["kind"],
  { values, rates }: IMoving,
  start: number,
  end: number,
): IAutoMovieStagedCurve | null {
  if (values.every((one) => one === 0) && rates.every((one) => one === 0))
    return null;
  const coefficients: Float64Array = new Float64Array(4 * values.length);
  values.forEach((value, c): void => {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * c,
      end - start,
      value,
      rates[c]!,
      0,
      0,
    );
  });
  return {
    kind,
    width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4,
    times: Float64Array.of(start, end),
    coefficients,
  };
}

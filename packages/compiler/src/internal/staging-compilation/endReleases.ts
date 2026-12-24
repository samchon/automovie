import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ILooseRequest } from "./ILooseRequest";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { fadeCurve } from "./fadeCurve";
import { foldAll } from "./foldAll";
import { nextReadOf } from "./nextReadOf";
import { nextReadingOf } from "./nextReadingOf";
import { standCurve } from "./standCurve";
import { statementInterval } from "./statementInterval";

/**
 * Lead released joints and roots back to their statements.
 *
 * At the end of a release they stand and move as their mechanics have left them. What that is away from
 * the statements runs out, in value and in rate, until the next second at which something reads it. It
 * is a closed form of the finished run, and a joint that is released again at once keeps its run.
 *
 * @param pieces The movement with the runs in it.
 * @param runs What ran in it. A release whose end no run has reached yet ends nothing.
 * @param root Whether the roots are led back, or the joints.
 */
export function endReleases(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  runs: IMovement["runs"],
  root: boolean,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const {
    passes,
    staging,
    schedule: { seconds },
    requests,
  } = timed;
  const members: readonly ILooseRequest.IMember[] = requests.flatMap(
    (request) => request.members,
  );
  const fades: readonly IAutoMovieResolvedPieces[] = members.flatMap(
    (member) => {
      const { body } = member.part;
      const second: number = seconds[member.to]!;
      const [last, next] = [
        pieces.find(
          (one) =>
            one.body === body &&
            one.interval.start < second &&
            second <= one.interval.end,
        ),
        pieces.find(
          (one) =>
            one.body === body &&
            one.interval.start <= second &&
            second < one.interval.end,
        ),
      ];
      if (
        last === undefined ||
        next === undefined ||
        !runs.some(({ run }) =>
          run.pieces.some(
            (one) => one.body === body && one.interval.end === second,
          ),
        )
      )
        return [];
      return root
        ? rootBack(member, second, last, next)
        : jointsBack(member, second, last, next);
    },
  );
  return fades.length === 0
    ? { success: true, value: pieces }
    : foldAll(passes, pieces, fades, staging.staging.tolerance);

  function jointsBack(
    { part: { body }, joints = [] }: ILooseRequest.IMember,
    second: number,
    last: IAutoMovieResolvedPieces,
    next: IAutoMovieResolvedPieces,
  ): readonly IAutoMovieResolvedPieces[] {
    return staging.bodies[body]!.rig.coordinates.flatMap(
      ({ of }, coordinate) => {
        if (!joints.includes(of)) return [];
        const begins: readonly number[] = members
          .filter((one) => one.part.body === body && one.joints?.includes(of))
          .map(({ from }) => seconds[from]!);
        const [before, behind] = [
          last.coordinates[coordinate] ?? null,
          next.coordinates[coordinate] ?? null,
        ];
        if (begins.includes(second) || before === null || behind === null)
          return [];
        const end: number = nextReadingOf(
          timed,
          next,
          coordinate,
          second,
          begins,
        );
        const fade: IAutoMovieStagedCurve | null = fadeCurve(
          "scalar",
          awayAt(before, behind, second),
          second,
          end,
        );
        return fade === null
          ? []
          : [
              {
                body,
                interval: { start: second, end },
                holder: next.holder,
                place: null,
                attitude: null,
                coordinates: next.coordinates.map((_, index) =>
                  index === coordinate ? fade : null,
                ),
                still: new Float64Array(next.still.length),
              },
            ];
      },
    );
  }

  function rootBack(
    { part: { body, loose } }: ILooseRequest.IMember,
    second: number,
    last: IAutoMovieResolvedPieces,
    next: IAutoMovieResolvedPieces,
  ): readonly IAutoMovieResolvedPieces[] {
    const isReleased: boolean = staging.statements.some(
      ({ statement, bodies }, number) =>
        statement.type === "release" &&
        statement.joints === undefined &&
        bodies[0] === body &&
        statementInterval(staging, seconds, number).end === second,
    );
    if (
      loose !== null ||
      !isReleased ||
      last.holder !== next.holder ||
      last.place === null ||
      last.attitude === null ||
      next.place === null ||
      next.attitude === null
    )
      return [];
    /** The end of the time in which nobody else takes the root over. */
    let until: number = next.interval.end;
    for (const one of pieces)
      if (
        one.body === body &&
        one.interval.start === until &&
        one.holder === next.holder
      )
        until = one.interval.end;
    const begins: readonly number[] = members.flatMap(({ part, from }) =>
      part.body === body && part.loose === null && seconds[from]! > second
        ? [seconds[from]!]
        : [],
    );
    const end: number = nextReadOf(
      timed,
      body,
      second,
      Math.min(until, ...begins),
    );
    const [place, attitude] = [
      fadeCurve(
        "place",
        awayAt(last.place, next.place, second),
        second,
        end,
      ),
      fadeCurve(
        "attitude",
        awayAt(last.attitude, next.attitude, second),
        second,
        end,
      ),
    ];
    if (place === null && attitude === null) return [];
    const interval = { start: second, end };
    return [
      {
        body,
        interval,
        holder: next.holder,
        place: place ?? standCurve("place", [0, 0, 0], interval),
        attitude: attitude ?? standCurve("attitude", [0, 0, 0, 0], interval),
        coordinates: next.coordinates.map(() => null),
        still: new Float64Array(next.still.length),
      },
    ];
  }
}

/** How far one curve is at a second from another one that goes on from there, in value and in rate. */
function awayAt(
  before: IAutoMovieStagedCurve,
  behind: IAutoMovieStagedCurve,
  second: number,
): Parameters<typeof fadeCurve>[1] {
  const [value, rate, other, goes] = [0, 1, 2, 3].map(
    () => new Float64Array(before.width),
  ) as [Float64Array, Float64Array, Float64Array, Float64Array];
  const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  readStagedCurve(before, second, "left", value, rate);
  readStagedCurve(behind, second, "right", other, goes);
  // An attitude and its opposite are one, so the nearer one counts.
  const sign: number =
    before.kind === "attitude" &&
    value.reduce((sum, one, at) => sum + one * other[at]!, 0) < 0
      ? -1
      : 1;
  return {
    values: value.map((one, at) => sign * one - other[at]!),
    rates: rate.map((one, at) => sign * one - goes[at]!),
  };
}

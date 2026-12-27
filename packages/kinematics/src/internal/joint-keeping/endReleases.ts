import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { awayAt } from "../curve-writing/awayAt";
import { fadeCurve } from "../curve-writing/fadeCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { foldAll } from "../leg-solving/foldAll";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { nextReadOf } from "../schedule-setting/nextReadOf";
import { nextReadingOf } from "../schedule-setting/nextReadingOf";
import { isReleasedUntil } from "./isReleasedUntil";

/**
 * Lead released joints and roots back to their statements.
 *
 * At the end of a release they stand and move as their mechanics have left them. What that is away from
 * the statements runs out, in value and in rate, until the next second at which something reads it. It
 * is a closed form of the finished run, and a joint that is released again at once keeps its run.
 *
 * A root that something bears then is led back by `keepHolders`, because that reads what bears it.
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
    staging,
    schedule: { seconds },
    requests,
  } = timed;
  const members: readonly ILooseRequest.IMember[] = requests.flatMap(
    (request) => request.members,
  );
  if (members.length === 0 || runs.length === 0)
    return { success: true, value: pieces };
  /** The pieces of each body in their order. */
  const own: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  for (const one of pieces) {
    const known: IAutoMovieResolvedPieces[] | undefined = own.get(one.body);
    if (known === undefined) own.set(one.body, [one]);
    else known.push(one);
  }
  const fades: readonly IAutoMovieResolvedPieces[] = members.flatMap(
    (member) => {
      const { body } = member.part;
      const second: number = seconds[member.to]!;
      if (
        !runs.some(({ run }) =>
          run.pieces.some(
            (one) => one.body === body && one.interval.end === second,
          ),
        )
      )
        return [];
      const last: IAutoMovieResolvedPieces | undefined = own.get(body)?.find(
        ({ interval: { start, end } }) => start < second && second <= end,
      );
      const next: IAutoMovieResolvedPieces | undefined = own.get(body)?.find(
        ({ interval: { start, end } }) => start <= second && second < end,
      );
      if (last === undefined || next === undefined) return [];
      return root
        ? rootBack(member, second, last, next)
        : jointsBack(member, second, last, next);
    },
  );
  return fades.length === 0
    ? { success: true, value: pieces }
    : foldAll(timed, pieces, fades);

  function jointsBack(
    { part: { body }, joints = [] }: ILooseRequest.IMember,
    second: number,
    last: IAutoMovieResolvedPieces,
    next: IAutoMovieResolvedPieces,
  ): readonly IAutoMovieResolvedPieces[] {
    /** The curves of the joints that run out until the same second. */
    const fades: Map<number, (IAutoMovieStagedCurve | null)[]> = new Map();
    for (
      const [coordinate, { of }] of
      staging.bodies[body]!.rig.coordinates.entries()
    ) {
      if (!joints.includes(of)) continue;
      const begins: readonly number[] = members
        .filter((one) => one.part.body === body && one.joints?.includes(of))
        .map(({ from }) => seconds[from]!);
      const [before, behind] = [
        last.coordinates[coordinate] ?? null,
        next.coordinates[coordinate] ?? null,
      ];
      if (begins.includes(second) || before === null || behind === null)
        continue;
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
      if (fade === null) continue;
      let curves: (IAutoMovieStagedCurve | null)[] | undefined = fades.get(end);
      if (curves === undefined)
        fades.set(end, (curves = next.coordinates.map(() => null)));
      curves[coordinate] = fade;
    }
    return Array.from(
      fades,
      ([end, coordinates]): IAutoMovieResolvedPieces => ({
        body,
        interval: { start: second, end },
        holder: next.holder,
        place: null,
        attitude: null,
        coordinates,
        still: new Float64Array(next.still.length),
      }),
    );
  }

  function rootBack(
    { part: { body, loose } }: ILooseRequest.IMember,
    second: number,
    last: IAutoMovieResolvedPieces,
    next: IAutoMovieResolvedPieces,
  ): readonly IAutoMovieResolvedPieces[] {
    if (
      loose !== null ||
      !isReleasedUntil(timed, body, second) ||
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
      fadeCurve("place", awayAt(last.place, next.place, second), second, end),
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

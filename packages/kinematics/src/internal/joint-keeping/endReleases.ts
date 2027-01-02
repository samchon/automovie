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
 * @param resumed Finished curves on the incoming side of a decision within a release fade.
 * @param root Whether the roots are led back, or the joints.
 */
export function endReleases(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  runs: IMovement["runs"],
  root: boolean,
  resumed?: readonly IAutoMovieResolvedPieces[],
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
  const cut = timed.begin === 0 ? -Infinity : seconds[timed.begin]!;
  const incoming = new Map<number, IAutoMovieResolvedPieces>();
  if (resumed)
    for (const one of resumed)
      if (
        one.interval.start < cut && cut <= one.interval.end &&
        !incoming.has(one.body)
      )
        incoming.set(one.body, one);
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
    type Fades = Map<number, (IAutoMovieStagedCurve | null)[]>;
    const original: Fades = new Map();
    const remaining: Fades = new Map();
    const atCut = second < cut
      ? own.get(body)?.find(({ interval }) => interval.start <= cut && cut < interval.end)
      : undefined;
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
      // A previous leg can end during the fade. Only the remaining offset from the
      // newly solved curve belongs to this layer, including its rate at the cut.
      const source = atCut && cut < end ? incoming.get(body)?.coordinates[coordinate] : null;
      const target = atCut?.coordinates[coordinate];
      const resume = !!source && !!target;
      const at = resume ? cut : second;
      const fades = resume ? remaining : original;
      const fade: IAutoMovieStagedCurve | null = fadeCurve(
        "scalar",
        resume ? awayAt(source, target, at) : awayAt(before, behind, at),
        at,
        end,
      );
      if (fade === null) continue;
      let curves: (IAutoMovieStagedCurve | null)[] | undefined = fades.get(end);
      if (curves === undefined)
        fades.set(end, (curves = next.coordinates.map(() => null)));
      curves[coordinate] = fade;
    }
    return [
      ...piecesFrom(original, second, next),
      ...(atCut ? piecesFrom(remaining, cut, atCut) : []),
    ];

    function piecesFrom(
      group: Fades,
      start: number,
      base: IAutoMovieResolvedPieces,
    ): IAutoMovieResolvedPieces[] {
      return Array.from(
        group,
        ([end, coordinates]): IAutoMovieResolvedPieces => ({
          body,
          interval: { start, end },
          holder: base.holder,
          place: null,
          attitude: null,
          coordinates,
          still: new Float64Array(base.still.length),
        }),
      );
    }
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
    if (second < cut && cut < end) {
      const source = incoming.get(body);
      const target = own.get(body)?.find(({ interval }) => interval.start <= cut && cut < interval.end);
      if (source && target && source.holder === target.holder &&
        source.place && source.attitude && target.place && target.attitude) {
        second = cut;
        last = source;
        next = target;
      }
    }
    const [place, attitude] = [
      fadeCurve("place", awayAt(last.place!, next.place!, second), second, end),
      fadeCurve(
        "attitude",
        awayAt(last.attitude!, next.attitude!, second),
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

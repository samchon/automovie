import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { meetByRoot } from "../contact-resting/meetByRoot";
import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { locateStatement } from "../finding-placing/locateStatement";
import { tellAt } from "../finding-placing/tellAt";
import { readPose } from "../frame-moving/readPose";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { borneBodies } from "../frame-owners/borneBodies";
import { ledInStep } from "../mass-leading/ledInStep";
import { groupPieces } from "../piece-joining/groupPieces";
import { statementInterval } from "../schedule-setting/statementInterval";
import { approachOf } from "../target-solving/approachOf";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { playMovement } from "./playMovement";
import { prepareStepInputs } from "./prepareStepInputs";

/**
 * Lead each root that only its mass will carry straight from one wished place to the next.
 *
 * The contacts need the way of the body, and the way of the mass needs the contacts. This
 * way opens the ring once: evenly between the places that wishes state for the root or the
 * mass, and to the place where something else takes the root over. Without such a place the
 * root stands. Then the mass is found over the contacts, and nothing of this way is left.
 *
 * @param step Number of the step whose bodies are led.
 */
export function firstWay(
  timed: ITimed,
  movement: IMovement,
  step: number,
  inputs = prepareStepInputs(timed)[step]!,
): IAutoMovieStagingResult<IMovement> {
  const { passes, staging, schedule } = timed;
  const stated: IAutoMovieResolvedPieces[] = [...movement.stated];
  const led: IMovement.ILed[] = [...movement.led];
  const piecesByBody = groupPieces(movement.pieces);
  // A wish behind the time of this step tells where the way goes, so it is laid to the end.
  for (const { body, interval } of ledInStep(timed, step)) {
    const section: IMovement.ILed = { body, interval };
    const life: IAutoMovieMotionInterval = {
      start: schedule.seconds[staging.bodies[body]!.from]!,
      end: schedule.seconds[staging.bodies[body]!.to]!,
    };
    const read = (
      second: number,
      side: "left" | "right",
      bodies: Iterable<number>,
    ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
      readPose({
        passes,
        staging,
        pieces: movement.pieces,
        bodies,
        second,
        side,
      });
    const begin: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
      interval.start,
      interval.start === life.start ? "right" : "left",
      [body],
    );
    if (!begin.success) return begin;
    const places: IPlace[] = [
      { second: interval.start, root: rootOf(begin.value, body) },
    ];

    for (const { second, wish } of listWishes(timed, section, inputs.wishes.get(body) ?? [])) {
      if (places.at(-1)!.second === second) continue;
      const needed: ReadonlySet<number> = borneBodies(staging, piecesByBody, [
        body,
        ...bodiesOfFrame(wish.frames[0]!),
        ...bodiesOfFrame(wish.frames[1]!),
      ]);
      const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
        second,
        "left",
        needed,
      );
      if (!there.success) return there;
      const { root } = places.at(-1)!;
      const met: IAutoMovieStagingResult<IAutoMovieResolvedPose> = meetByRoot(
        timed,
        movement.pieces,
        {
          bodies: there.value.bodies.map((one) => (one.body === body
            ? { ...one, root }
            : one)),
        },
        second,
        wish,
        body,
      );
      // A wish that the root cannot meet costs its own place alone.
      if (!met.success)
        met.errors.forEach(
          tellAt(
            passes,
            locateStatement(staging.staging.statements, wish.address),
          ),
        );
      else {
        // Contacts at the departure read this preview before the final
        // approach is laid. Keep the last pose until the root sets off.
        const from = approachOf(wish)?.from;
        if (from !== undefined && from !== null) {
          const start = schedule.seconds[from]!;
          if (places.at(-1)!.second < start && start < second)
            places.push({ second: start, root });
        }
        places.push({ second, root: rootOf(met.value, body) });
      }
    }
    if (interval.end < life.end && places.at(-1)!.second < interval.end) {
      const next: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
        interval.end,
        "right",
        [body],
      );
      if (!next.success) return next;
      places.push({ second: interval.end, root: rootOf(next.value, body) });
    }

    const index: number = stated.findIndex((one) => one.body === body);
    const entry: IAutoMovieResolvedPieces = stated[index]!;
    const write = (
      kind: "place" | "attitude",
      numbersOf: (place: IPlace) => readonly number[],
    ): IAutoMovieStagedCurve =>
      overwriteCurve({
        kind,
        before: entry[kind],
        curve:
          places.length === 1
            ? null
            : chainCurves(
                places.slice(1).map((to, number) => {
                  const from: readonly number[] = numbersOf(places[number]!);
                  const goal: readonly number[] = numbersOf(to);
                  // Both signs of all four numbers are one attitude, and the nearer one is the shorter turn.
                  const sign: number = kind === "attitude" && from.reduce((
                    sum,
                    one,
                    c,
                  ) => sum + one * goal[c]!, 0) < 0 ? -1 : 1;
                  return lineCurve(kind, places[number]!.second, to.second, from, goal.map((
                    one,
                  ) => sign * one));
                }),
              ),
        values: Float64Array.from(numbersOf(places[0]!)),
        time: interval,
        life,
      });
    stated[index] = {
      ...entry,
      place: write("place", ({ root: { position } }) => [position.x, position.y, position.z]),
      attitude: write("attitude", ({ root: { rotation } }) => [rotation.x, rotation.y, rotation.z, rotation.w]),
    };
    led.push(section);
  }
  return led.length === movement.led.length
    ? { success: true, value: movement }
    : playMovement(timed, { ...movement, stated, led });
}

/** A root at one second. */
interface IPlace {
  readonly second: number;
  readonly root: IAutoMovieResolvedPose.IBody["root"];
}

function rootOf(
  { bodies }: IAutoMovieResolvedPose,
  body: number,
): IPlace["root"] {
  return bodies.find((one) => one.body === body)!.root;
}

/** Wishes for a place of the root or of the mass, in order of time and the strongest first. */
function listWishes(
  { staging, schedule }: ITimed,
  { interval }: IMovement.ILed,
  indices: readonly number[],
): readonly { readonly second: number; readonly wish: IAutoMovieResolvedStatement }[] {
  return indices
    .flatMap((number) => {
      const wish = staging.statements[number]!;
      const second: number = statementInterval(staging, schedule.seconds, number).start;
      return interval.start < second && second <= interval.end ? [{ second, wish }] : [];
    })
    .sort((a, b) => a.second - b.second || (a.wish.rank ?? 0) - (b.wish.rank ?? 0));
}

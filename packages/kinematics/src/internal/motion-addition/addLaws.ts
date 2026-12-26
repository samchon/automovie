import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IAdditionSlot } from "./IAdditionSlot";
import type { IAdditionWork } from "./IAdditionWork";
import type { IDrawnPart } from "./IDrawnPart";
import type { LaidAddition } from "./LaidAddition";
import { UNTOLD } from "./UNTOLD";
import { constantPieces } from "./constantPieces";
import { coordinateName } from "./coordinateName";
import { drawManner } from "./drawManner";
import { gatherSlots } from "./gatherSlots";
import { greatestSize } from "./greatestSize";
import { lawSize } from "./lawSize";
import { layAddition } from "./layAddition";
import { orderLags } from "./orderLags";
import { readAddition } from "./readAddition";
import { readTrack } from "./readTrack";
import { scalePieces } from "./scalePieces";
import { spanPieces } from "./spanPieces";
import { sumPieces } from "./sumPieces";
import { tellAddition } from "./tellAddition";

/**
 * Add all laws and draws to the coordinates below them, each coordinate after those that it
 * trails, and write what moves a frame over time.
 *
 * The tolerance of a coordinate is divided evenly among its additions that are not exact. An
 * addition is written once, for the target that asks most of it. One that cannot be laid costs
 * itself alone. Where that shows only while it is written, the others keep the smaller error that
 * they would have had beside it.
 */
export function addLaws(
  props: AutoMovieKinematicsMotionAddition.IProps,
  jumpTolerance: AutoMovieKinematicsMotionAddition.IProps["tolerance"] = props.tolerance,
): IAutoMovieStagingResult<AutoMovieKinematicsMotionAddition.IAdded, AutoMovieKinematicsMotionAddition.IAdded> {
  const { staging, schedule: { seconds }, pieces, tolerance } = props;
  const findings: StagedFinding[] = [];
  const draws: IDrawnPart[] = [];
  let works: readonly IAdditionWork[] = Array.from(props.additions).flatMap(
    (statement): readonly IAdditionWork[] => {
      if (staging.statements[statement]!.statement.type !== "manner") {
        const work: IAdditionWork | null = readAddition(
          props,
          statement,
          findings,
        );
        return work === null ? [] : [work];
      }
      draws.push(
        ...drawManner(props, statement, movementOf, findings).map((one) => ({ ...one, statement })),
      );
      return [];
    },
  );
  let slots: readonly IAdditionSlot[] = gatherSlots(works, draws);
  let { order, rings } = orderLags(works, slots);
  // Each time at least one addition gives way, so this ends.
  while (rings.length > 0) {
    for (const { slots: ring, yields } of rings) {
      const names: string = ring.map((slot) => coordinateName(staging, slots[slot]!.body, slots[slot]!.coordinate)).join(
        ", then ",
      );
      findings.push(tellAddition(yields.statement, {
        kind: "cycle", value: names, expected: "Coordinates of which one is ahead of all others",
        reason: `Each of these trails the next one: ${names}. This addition is the last one in the text that closes the ring, so it is left out.`,
        fix: "Leave out one of these additions, or name another coordinate that is ahead.",
      }));
    }
    const left: ReadonlySet<IAdditionWork> = new Set(
      rings.map(({ yields }) => yields),
    );
    works = works.filter((work) => !left.has(work));
    slots = gatherSlots(works, draws);
    ({ order, rings } = orderLags(works, slots));
  }

  // The greatest error of a law of 1 that every target of an addition allows.
  const allowed: Map<IAdditionWork, number> = new Map(
    works.map((work) => [work, Infinity]),
  );
  for (const { body, coordinate, uses } of slots) {
    const share: number = uses.filter(({ work }) => work.steps > 0).length;
    if (share === 0) continue;
    const most: number = coordinateTolerance(
      staging.bodies[body]!.rig,
      coordinate,
      tolerance,
    );
    if (most === 0) {
      for (const { work, weight } of uses) {
        if (work.steps === 0) continue;
        const size: number = sizeOf(work);
        allowed.set(
          work,
          Math.min(allowed.get(work)!, (UNTOLD * size) / share),
        );
        findings.push(tellAddition(work.statement, {
          kind: "missing", value: UNTOLD * size * Math.abs(weight), expected: "A channel with a tolerance or a range",
          reason: `${coordinateName(staging, body, coordinate)} states neither, so nothing tells how near its curve has to come. A thousandth of the size of the addition is taken.`,
          fix: "State the tolerance of the channel.",
        }, "warning"));
      }
      continue;
    }
    for (const { work, weight } of uses)
      if (work.steps > 0)
      allowed.set(work, Math.min(allowed.get(work)!, most / share / Math.abs(weight)));
  }
  for (const work of works)
    for (const target of work.frames) {
      const { move, turn } = frameTarget(work, target);
      allowed.set(
        work,
        Math.min(
          allowed.get(work)!,
          tolerance.distance / lengthOf(move),
          tolerance.angle / lengthOf(turn),
          // How fast the frame moves is not known yet, so the error is a share of the size.
          movingFrom(work) === null ? Infinity : UNTOLD * sizeOf(work),
        ),
      );
    }

  const laid: Map<IAdditionWork, LaidAddition | null> = new Map();
  const sums: Map<string, IAutoMovieStagedCurve> = new Map();
  const jumps: Map<IAdditionWork, IJump> = new Map();
  const parts: IPart[] = [];
  for (const number of order) {
    const { body, coordinate, uses, drawn } = slots[number]!;
    const track: IAutoMovieStagedCurve = readTrack(pieces, body, coordinate)!;
    let trackStart: number = Infinity;
    let trackEnd: number = -Infinity;
    for (let i: number = 0; i < pieces.length; ++i) {
      const one = pieces[i]!;
      if (one.body === body && one.interval.start < one.interval.end) {
        if (one.interval.start < trackStart) trackStart = one.interval.start;
        if (one.interval.end > trackEnd) trackEnd = one.interval.end;
      }
    }
    const own: IPart[] = drawn.map(({ statement, curve }) => ({
      statement,
      body,
      coordinate,
      curve,
    }));
    for (const { work, weight, delay } of uses) {
      const term: IAutoMovieStagedCurve | null = readTerm(work, delay);
      if (term === null) continue;
      own.push({
        statement: work.statement,
        body,
        coordinate,
        curve: scalePieces(term, weight),
      });
      noteJump(
        work,
        term,
        Math.abs(weight),
        coordinateTolerance(staging.bodies[body]!.rig, coordinate, jumpTolerance),
        { start: trackStart, end: trackEnd },
        coordinateName(staging, body, coordinate),
      );
    }
    if (own.length > 0)
      sums.set(`${body} ${coordinate}`, sumPieces([track, ...own.map((
      { curve },
    ) => curve)], [...track.times, ...seconds]));
    parts.push(...own);
  }

  const frames: AutoMovieKinematicsMotionAddition.IFrame[] = [];
  for (const work of works) {
    const moving: number | null = movingFrom(work);
    for (const target of work.frames) {
      const { move, turn, delay } = frameTarget(work, target);
      const term: IAutoMovieStagedCurve | null = lengthOf(move) === 0 && lengthOf(turn) === 0
        ? null
        : readTerm(work, delay);
      if (term === null) continue;
      const over: IAutoMovieStagedCurve = sumPieces(
        [constantPieces(0, seconds[0]!, seconds[1]!), term],
        seconds,
      );
      frames.push({
        addition: work.statement,
        target,
        move: spread(over, move),
        turn: spread(over, turn),
        ...(moving === null ? {} : { moving }),
      });
      // How far it jumps shows with the speed.
      if (moving !== null) continue;
      const film: IAutoMovieMotionInterval = {
        start: seconds[0]!,
        end: seconds[1]!,
      };
      noteJump(
        work,
        term,
        lengthOf(move),
        jumpTolerance.distance,
        film,
        `the place of target ${target}`,
      );
      noteJump(
        work,
        term,
        lengthOf(turn),
        jumpTolerance.angle,
        film,
        `the turn of target ${target}`,
      );
    }
  }

  for (const [work, { size, of }] of jumps)
    findings.push(tellAddition(work.statement, {
      kind: "conflict", value: size, expected: "A ramp above 0, or a law that is 0 where the addition begins and ends",
      reason: `Without a ramp the addition jumps by ${size} at ${of}.`, fix: "State a ramp.",
    }, "warning"));

  return answerWith(
    {
      pieces: pieces.filter(({ body }) => slots.some((slot) => slot.body === body && sums.has(`${body} ${slot.coordinate}`))).map(
        (one) => ({
          ...one,
          coordinates: one.coordinates.map((curve, coordinate) => {
            const sum: IAutoMovieStagedCurve | undefined = sums.get(
              `${one.body} ${coordinate}`,
            );
            return sum && one.interval.start < one.interval.end
              ? spanPieces(sum, one.interval.start, one.interval.end)
              : curve;
          }),
        }),
      ),
      frames,
      parts,
    },
    findings,
  );

  function movementOf(body: number): IAutoMovieMotionInterval | null {
    const own: readonly IAutoMovieMotionInterval[] = pieces.filter((one) => one.body === body).map(
      ({ interval }) => interval,
    );
    const start: number = Math.min(...own.map((one) => one.start));
    const end: number = Math.max(...own.map((one) => one.end));
    return start < end ? { start, end } : null;
  }

  /** The greatest size of an addition before the factor of its target, or 1 where it has none. */
  function sizeOf(work: IAdditionWork): number {
    return work.scales.reduce((product, scale) => product * greatestSize(scale), lawSize(work, leadersOf(work, () => undefined))) || 1;
  }

  /** The second just before which the speed of a target counts, or `null` where none does. */
  function movingFrom(
    { addition: { law }, given }: IAdditionWork,
  ): number | null {
    return law.type === "decay" && law.start === "motion" ? (given as number) : null;
  }

  /** One addition for a target with a delay. It is written when the first one asks for it. */
  function readTerm(
    work: IAdditionWork,
    delay: number,
  ): IAutoMovieStagedCurve | null {
    let answer: LaidAddition | null | undefined = laid.get(work);
    if (answer === undefined) {
      const leaders: readonly IAutoMovieStagedCurve[] = leadersOf(work, (key) =>
        sums.get(key),
      );
      answer =
        layAddition(work, allowed.get(work)!, leaders.length === 0 ? null : sumPieces(leaders, seconds), findings);
      laid.set(work, answer);
    }
    return answer === null ? null : answer(delay);
  }

  /** The curves that a law trails, finished ones where they are known. */
  function leadersOf(
    { ahead }: IAdditionWork,
    finished: (key: string) => IAutoMovieStagedCurve | undefined,
  ): readonly IAutoMovieStagedCurve[] {
    return ahead === null
      ? []
      : Array.from(
          ahead.coordinates,
          (one) => (finished(`${ahead.body} ${one}`) ?? readTrack(pieces, ahead.body, one))!,
        );
  }

  /**
   * Keep the greatest value above `least` that an addition has where it begins or ends within
   * the movement. A swing starts with a stated jump, so only its end counts.
   */
  function noteJump(
    work: IAdditionWork, { times, coefficients, repeats }: IAutoMovieStagedCurve, weight: number, least: number, movement: IAutoMovieMotionInterval, of: string,
  ): void {
    const last: number = times.length - 1;
    const begun: number = work.begin > movement.start && work.addition.law.type !== "decay"
      ? Math.abs(coefficients[0]!)
      : 0;
    const finalRise: number = repeats === undefined ? 0 : (repeats.count - 1) * repeats.rise[0]!;
    const ended: number = work.end < movement.end
      ? Math.abs(
          AutoMovieGeometryCubicPieceOperations.cubicValue(
            coefficients,
            4 * (last - 1),
            times[last]! - times[last - 1]!,
          ) + finalRise,
        )
      : 0;
    const size: number = weight * Math.max(begun, ended);
    if (size > least && size > (jumps.get(work)?.size ??
      0))
      jumps.set(work, { size, of });
  }

  function frameTarget(
    { addition }: IAdditionWork,
    target: number,
  ): { readonly move: IAutoMovieVector3; readonly turn: IAutoMovieVector3; readonly delay: number } {
    const none: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const stated = addition.on[target]!;
    return stated.type === "frame"
      ? {
          move: stated.move ?? none,
          turn: stated.turn ?? none,
          delay: stated.delay ?? 0,
        }
      : { move: none, turn: none, delay: 0 };
  }

  function lengthOf({ x, y, z }: IAutoMovieVector3): number {
    return Math.sqrt(x * x + y * y + z * z);
  }

  /** A curve of one number along a direction. */
  function spread(
    { times, coefficients, repeats }: IAutoMovieStagedCurve,
    { x, y, z }: IAutoMovieVector3,
  ): IAutoMovieStagedCurve {
    const along: Float64Array = new Float64Array(3 * coefficients.length);
    for (let piece: number = 0; piece < times.length - 1; ++piece)
      for (const [axis, size] of [x, y, z].entries())
        for (let power: number = 0; power < 4; ++power)
          along[4 * (3 * piece +
          axis) +
          power] = size * coefficients[4 * piece +
          power]!;
    return {
      kind: "place",
      width: 3,
      times,
      coefficients: along,
      ...(repeats === undefined
        ? {}
        : {
            repeats: {
              count: repeats.count,
              rise: Float64Array.of(
                x * repeats.rise[0]!,
                y * repeats.rise[0]!,
                z * repeats.rise[0]!,
              ),
            },
          }),
    };
  }
}

type IPart = AutoMovieKinematicsMotionAddition.IPart;

/** The greatest jump that an addition makes where it begins or ends. */
interface IJump {
  readonly size: number;
  readonly of: string;
}

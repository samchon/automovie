import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { equalCurves } from "../staged-motion/equalCurves";
import type { IAdditionSlot } from "./IAdditionSlot";
import type { IAdditionWork } from "./IAdditionWork";
import type { IDrawnPart } from "./IDrawnPart";
import type { IWrittenAdditions } from "./IWrittenAdditions";
import { UNTOLD } from "./UNTOLD";
import { constantPieces } from "./constantPieces";
import { coordinateName } from "./coordinateName";
import { drawManner } from "./drawManner";
import { gatherSlots } from "./gatherSlots";
import { greatestSize } from "./greatestSize";
import { lawSize } from "./lawSize";
import { layAddition } from "./layAddition";
import { orderLags } from "./orderLags";
import { prepareTracks } from "./prepareTracks";
import { readAddition } from "./readAddition";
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
 *
 * @param before What the same statements were written to at the same seconds and tolerance, over
 *   another movement. A law that reads nothing of the movement stays, and so does every sum of
 *   which no part has changed.
 */
export function addLaws(
  props: AutoMovieKinematicsMotionAddition.IProps,
  jumpTolerance: AutoMovieKinematicsMotionAddition.IProps["tolerance"] = props.tolerance,
  before?: IWrittenAdditions,
  limitLag?: (statement: number, allowed: number) => void,
): IAutoMovieStagingResult<IWrittenAdditions.IAdded, IWrittenAdditions.IAdded> {
  const { staging, schedule: { seconds }, pieces, tolerance } = props;
  const findings: StagedFinding[] = [];
  const { trackOf, life, motion } = prepareTracks(pieces);
  // These indexes live for this compilation only. A finished layer
  // carries the outputs themselves, without lookup closures.
  const previousLaws = new Map(before?.laws);
  const previousSums = new Map(before?.sums);
  const previousDraws = new Map(before?.draws);
  const drawnBy: Map<number, IWrittenAdditions.IDraw> = new Map();
  const draws: IDrawnPart[] = [];
  let works: readonly IAdditionWork[] = Array.from(props.additions).flatMap(
    (statement): readonly IAdditionWork[] => {
      if (staging.statements[statement]!.statement.type !== "manner") {
        const work: IAdditionWork | null = readAddition(
          props,
          statement,
          trackOf,
          findings,
        );
        return work === null ? [] : [work];
      }
      const draw: IWrittenAdditions.IDraw = drawOnce(statement);
      drawnBy.set(statement, draw);
      findings.push(...draw.findings);
      draws.push(...draw.parts);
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

  if (limitLag) {
    // A factor can cancel its leader at the largest scale, yet leave a
    // nonzero lag at another scale. Propagate absolute bounds in the same
    // order as the actual coordinates, before combining signed terms.
    const sizes = new Map<string, number>();
    const changing = new Set<string>();
    const bounds = new Map<IAdditionWork, number>();
    const sizeOfLaw = (work: IAdditionWork): number => {
      const known = bounds.get(work);
      if (known !== undefined) return known;
      let size = 0;
      if (work.ahead === null) size = lawSize(work, []);
      else {
        const { body, coordinates } = work.ahead;
        for (const coordinate of coordinates)
          size +=
            2 * (sizes.get(`${body} ${coordinate}`) ??
            greatestSize(trackOf(body, coordinate)!));
      }
      for (const scale of work.scales) size *= greatestSize(scale);
      bounds.set(work, size);
      return size;
    };
    const varies = ({ ahead }: IAdditionWork): boolean =>
      ahead !== null &&
        ahead.coordinates.some((coordinate) => changing.has(`${ahead.body} ${coordinate}`));
    for (const number of order) {
      const { body, coordinate, uses, drawn } = slots[number]!;
      const key = `${body} ${coordinate}`;
      let size = greatestSize(trackOf(body, coordinate)!);
      for (const part of drawn) size += greatestSize(part.curve);
      for (const { work, weight } of uses) {
        const part = Math.abs(weight) * sizeOfLaw(work);
        size += part;
        if (work.addition.follows !== undefined || varies(work))
          changing.add(key);
        if (varies(work) && part > 0)
          limitLag(work.statement, coordinateTolerance(staging.bodies[body]!.rig, coordinate, tolerance) / part || UNTOLD);
      }
      sizes.set(key, size);
    }
    for (const work of works) {
      if (!varies(work)) continue;
      for (const target of work.frames) {
        const { move, turn } = frameTarget(work, target);
        const size = sizeOfLaw(work);
        if (size > 0)
          limitLag(work.statement, Math.min(tolerance.distance / lengthOf(move), tolerance.angle / lengthOf(turn)) / size);
      }
    }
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

  const byDelay = new Map<number, ReadonlyMap<number, IAutoMovieStagedCurve | null>>();
  const laid: Map<number, IWrittenAdditions.ILaw> = new Map();
  const sums: Map<string, IWrittenAdditions.ISum> = new Map();
  const jumps: Map<IAdditionWork, IJump> = new Map();
  const parts: IPart[] = [];
  for (const number of order) {
    const { body, coordinate, uses, drawn } = slots[number]!;
    const track: IAutoMovieStagedCurve = trackOf(body, coordinate)!;
    const terms: IWrittenAdditions.ITerm[] = [];
    for (const { work, weight, delay } of uses) {
      const term: IAutoMovieStagedCurve | null = readTerm(work, delay);
      if (term === null) continue;
      terms.push({ statement: work.statement, curve: term, weight });
      noteJump(
        work,
        term,
        Math.abs(weight),
        coordinateTolerance(
          staging.bodies[body]!.rig,
          coordinate,
          jumpTolerance,
        ),
        motion.get(body)!,
        coordinateName(staging, body, coordinate),
      );
    }
    if (terms.length + drawn.length === 0) continue;
    const key: string = `${body} ${coordinate}`;
    const known: IWrittenAdditions.ISum | undefined = previousSums.get(key);
    const sum: IWrittenAdditions.ISum = known !== undefined && hasSameParts(known, track, terms, drawn)
      ? known
      : sumOf(body, coordinate, track, terms, drawn);
    sums.set(key, sum);
    parts.push(...sum.parts);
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

  for (const law of laid.values()) findings.push(...law.findings);
  for (const [work, { size, of }] of jumps)
    findings.push(tellAddition(work.statement, {
      kind: "conflict", value: size, expected: "A ramp above 0, or a law that is 0 where the addition begins and ends",
      reason: `Without a ramp the addition jumps by ${size} at ${of}.`, fix: "State a ramp.",
    }, "warning"));

  const changed: ReadonlySet<number> = new Set(parts.map(({ body }) => body));
  const priorPairs = new Map<string, IWrittenAdditions.IPair>();
  for (const pair of before?.pairs ?? []) {
    const { body, interval: { start, end } } = pair.below;
    const key = `${body}/${start}/${end}`;
    if (!priorPairs.has(key)) priorPairs.set(key, pair);
  }
  const pairs: readonly IWrittenAdditions.IPair[] = pieces.filter(({ body }) => changed.has(body)).map(
    addTo,
  );
  return answerWith(
    {
      pieces: pairs.map(({ whole }) => whole),
      frames,
      parts,
      written: { laws: [...laid], draws: [...drawnBy], sums: [...sums], pairs },
    },
    findings,
  );

  /** What a manner draws. It reads of the movement only when its body begins and ends. */
  function drawOnce(statement: number): IWrittenAdditions.IDraw {
    const movement: IAutoMovieMotionInterval | null = movementOf(
      staging.statements[statement]!.bodies[0]!,
    );
    const known: IWrittenAdditions.IDraw | undefined = previousDraws.get(
      statement,
    );
    if (
      known !== undefined &&
      known.movement?.start === movement?.start &&
      known.movement?.end === movement?.end
    )
      return known;
    const told: StagedFinding[] = [];
    const drawn: readonly IDrawnPart[] = drawManner(props, statement, () => movement, told).map(
      (one) => ({ ...one, statement }),
    );
    return { movement, parts: drawn, findings: told };
  }

  /** An entry of the movement with its sums, and with the curves from before where they are the same. */
  function addTo(below: IAutoMovieResolvedPieces): IWrittenAdditions.IPair {
    const { body, interval: { start, end } } = below;
    const known = priorPairs.get(`${body}/${start}/${end}`);
    if (start === end) return { below, whole: below };
    const coordinates: readonly (IAutoMovieStagedCurve | null)[] = below.coordinates.map(
      (curve, coordinate) => {
        const key: string = `${body} ${coordinate}`;
        const sum: IWrittenAdditions.ISum | undefined = sums.get(key);
        if (sum === undefined) return curve;
        return known !== undefined && previousSums.get(key) === sum
          ? known.whole.coordinates[coordinate]!
          : spanPieces(sum.curve, start, end);
      },
    );
    return known?.below === below && coordinates.every((curve, coordinate) => curve === known.whole.coordinates[coordinate])
      ? known
      : { below, whole: { ...below, coordinates } };
  }

  /** Add to one coordinate all that was drawn for it and all laws. */
  function sumOf(
    body: number,
    coordinate: number,
    track: IAutoMovieStagedCurve,
    terms: readonly IWrittenAdditions.ITerm[],
    drawn: readonly IDrawnPart[],
  ): IWrittenAdditions.ISum {
    const own: readonly IPart[] = [
      ...drawn.map(({ statement, curve }): IPart => ({ statement, body, coordinate, curve })),
      ...terms.map(({ statement, curve, weight }): IPart => ({ statement, body, coordinate, curve: scalePieces(curve, weight) })),
    ];
    return {
      track,
      terms,
      drawn,
      parts: own,
      curve: sumPieces(
        [track, ...own.map(({ curve }) => curve)],
        [...track.times, ...seconds],
      ),
    };
  }

  function movementOf(body: number): IAutoMovieMotionInterval | null {
    const interval = life.get(body);
    return interval !== undefined && interval.start < interval.end
      ? interval
      : null;
  }

  /** The greatest size of an addition before the factor of its target, or 1 where it has none. */
  function sizeOf(work: IAdditionWork): number {
    return work.scales.reduce((product, scale) => product * greatestSize(scale), lawSize(work, leadersOf(work, () => undefined))) ||
      1;
  }

  /** The second just before which the speed of a target counts, or `null` where none does. */
  function movingFrom(
    { addition: { law }, given }: IAdditionWork,
  ): number | null {
    return law.type === "decay" && law.start === "motion"
      ? (given as number)
      : null;
  }

  /** One addition for a target with a delay. It is written when the first one asks for it. */
  function readTerm(
    work: IAdditionWork,
    delay: number,
  ): IAutoMovieStagedCurve | null {
    let curves = byDelay.get(work.statement);
    if (curves === undefined) {
      const law = writeLaw(work);
      laid.set(work.statement, law);
      curves = new Map(law.curves);
      byDelay.set(work.statement, curves);
    }
    return curves.get(delay) ?? null;
  }

  /** Write a law, or take the one from before when it reads nothing of the movement. */
  function writeLaw(work: IAdditionWork): IWrittenAdditions.ILaw {
    const { statement, addition: { law, follows } } = work;
    const most: number = allowed.get(work)!;
    const known: IWrittenAdditions.ILaw | undefined = previousLaws.get(
      statement,
    );
    const isAlone: boolean = follows === undefined &&
      law.type !== "lag" &&
      movingFrom(work) === null;
    if (isAlone && known?.tolerance === most) return known;
    const leaders: readonly IAutoMovieStagedCurve[] = leadersOf(
      work,
      (key) => sums.get(key)?.curve,
    );
    const told: StagedFinding[] = [];
    const write = layAddition(
      work,
      most,
      leaders.length === 0 ? null : sumPieces(leaders, seconds),
      told,
    );
    const delays = new Set(work.uses.map(({ delay }) => delay));
    for (const target of work.frames) {
      const { move, turn, delay } = frameTarget(work, target);
      if (lengthOf(move) > 0 || lengthOf(turn) > 0) delays.add(delay);
    }
    const curves = Array.from(
      delays,
      (delay) => [delay, write?.(delay) ?? null] as const,
    );
    return { tolerance: most, curves, findings: told };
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
          (one) => (finished(`${ahead.body} ${one}`) ?? trackOf(ahead.body, one))!,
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
    const finalRise: number = repeats === undefined
      ? 0
      : (repeats.count - 1) * repeats.rise[0]!;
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

/** Whether a coordinate has the same curve below it and gets the same additions as before. */
function hasSameParts(
  known: IWrittenAdditions.ISum,
  track: IAutoMovieStagedCurve,
  terms: readonly IWrittenAdditions.ITerm[],
  drawn: readonly IDrawnPart[],
): boolean {
  return (
    known.terms.length === terms.length &&
    known.drawn.length === drawn.length &&
    known.drawn.every((one, index) => one === drawn[index]) &&
    known.terms.every(({ curve, weight }, index) => curve === terms[index]!.curve && weight === terms[index]!.weight) &&
    equalCurves(known.track, track)
  );
}

type IPart = AutoMovieKinematicsMotionAddition.IPart;

/** The greatest jump that an addition makes where it begins or ends. */
interface IJump {
  readonly size: number;
  readonly of: string;
}

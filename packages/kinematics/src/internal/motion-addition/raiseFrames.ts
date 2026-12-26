import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { holderLink } from "../frame-owners/holderLink";
import { comparedFrames } from "../least-work/comparedFrames";
import { poseBody } from "../least-work/poseBody";
import { readsMass } from "../least-work/readsMass";
import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import { meetsPose } from "../pose-solve/meetsPose";
import { frameBodies } from "../solve-order/frameBodies";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { takeStaged } from "../staged-answers/takeStaged";
import { ADDITION_SHARE } from "./ADDITION_SHARE";
import { raisingSeconds } from "./raisingSeconds";

/**
 * Lead the frames of additions to their places over a finished movement.
 *
 * Each part is solved once at each of its seconds, and once more where the movement below has a
 * bend, since its rates differ there on both sides. Then the joined movement is looked at between each
 * two solved seconds, and only where it misses what is asked, that second is solved too and both halves
 * are looked at again. A joint that closes a limb follows no cubic, so a held foot would leave its place
 * there. A bend that was left out is seen by the same looks, so one share of the tolerance bears all of it.
 *
 * Where a link begins or ends to be held the difference goes over from one demand to another one, so
 * nothing is asked in between. A root whose holder changes is joined anew
 * from there, because its place is then stated in another frame.
 */
export function raiseFrames(
  props: AutoMovieKinematicsMotionAddition.IRaising,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const told: StagedFinding[] = [];
  const raised: IAutoMovieResolvedPieces[] = [];
  for (const one of props.parts) {
    const { unknowns } = one.part;
    const held: AutoMovieKinematicsMotionAddition.IRaising["held"] = props.held.filter(
      ({ body }) => unknowns.some((other) => other.body === body),
    );
    const missed: Map<number, IMissed> = new Map();
    for (const run of holderRuns(props, one)) {
      const holders: Int32Array = new Int32Array(props.staging.bodies.length).fill(-1);
      for (const { body } of unknowns)
        holders[body] = findPieces(props.pieces, body, run.start, "right")?.holder ?? -1;
      const near = (
        second: number,
        side: AutoMovieCompilerSide,
      ): INear | null => readNear(props, one, holders, second, side, told);
      const looks: ReadonlySet<number> = new Set(one.looks);
      const seconds: readonly number[] = raisingSeconds(run, [...one.keys, ...looks], held, one.ramp);
      const isLooked = (second: number): boolean =>
        unknowns.length > 0 && run.start < second && second < run.end && looks.has(second) &&
        !held.some(({ interval }) => interval.start === second || interval.end === second);
      const bends: readonly number[] = seconds.filter((second) => !isLooked(second));
      /** The longer of both times from a second to the bends around it. No joined piece beside it lasts longer. */
      const lengthAt = (second: number): number => {
        const [before, after] = [bends.filter((at) => at < second), bends.filter((at) => at > second)];
        return Math.max(second - (before.at(-1) ?? second), (after[0] ?? second) - second);
      };
      const startNear: INear | null =
        one.ramp > 0 && run.start === one.interval.start
          ? near(run.start, "right")
          : null;
      const endNear: INear | null =
        one.ramp > 0 && run.end === one.interval.end
          ? near(run.end, "left")
          : null;
      const fadeStart: boolean =
        startNear !== null && isRested(props, startNear, lengthAt(run.start));
      const fadeEnd: boolean = endNear !== null && isRested(props, endNear, lengthAt(run.end));
      const knots: AutoMovieKinematicsPoseJoining.IKnot[] = [];
      /**
       * Solve the poses of a second, and tell whether there are any.
       *
       * @param joined The movement with what is joined already. Where it serves the second, or nothing can bring it nearer, none is solved.
       */
      const visit = (second: number, joined: readonly IAutoMovieResolvedPieces[] | null): boolean => {
        const [before, after] = [
          second > run.start
            ? second === run.end && endNear !== null
              ? endNear
              : near(second, "left")
            : null,
          second < run.end
            ? second === run.start && startNear !== null
              ? startNear
              : near(second, "right")
            : null,
        ];
        const passes: boolean = before !== null && after !== null && isAlike(props, before, after, lengthAt(second));
        const stood: IAutoMovieResolvedPose | null = passes && joined !== null ? poseIn(joined, second, after!) : null;
        if (stood !== null && isServed(stood, second, after!)) return false;
        const solve = (
          entry: INear | null,
          side: AutoMovieCompilerSide,
        ): IAutoMovieResolvedPose | null =>
          entry && solveKey(props, one, { second, side, near: entry.pose, wanted: entry.wanted, held, passes }, missed, told);
        const right: IAutoMovieResolvedPose | null = solve(after, "right");
        const left: IAutoMovieResolvedPose | null = passes ? null : solve(before, "left");
        if (right === null && left === null) return false;
        // What is held or a limit can leave less than what is asked. Then the joined pose is good enough where it is the solved one.
        if (stood !== null && !isServed(right!, second, after!) && isOnePose(props, stood, right!, 0)) return false;
        knots.push({ second, before: right === null ? null : left, after: (right ?? left)! });
        return true;
      };
      // At a border the piece of the other holder states the root in other axes.
      const base: readonly IAutoMovieResolvedPieces[] = props.pieces.filter(({ interval }) =>
        run.start === run.end || (interval.start < run.end && run.start < interval.end));
      const join = (findings: StagedFinding[]): readonly IAutoMovieResolvedPieces[] =>
        takeStaged(
          AutoMovieKinematicsPoseJoining.join({
            staging: props.staging,
            base,
            unknowns,
            holders,
            knots: [...knots].sort((a, b) => a.second - b.second),
            ends: [
              fadeStart ? { type: "nothing", second: run.start } : { type: "kept" },
              fadeEnd ? { type: "nothing", second: run.end } : { type: "kept" },
            ],
          }),
          findings,
        );
      /** The movement with the poses that are solved so far. */
      const readJoined = (): readonly IAutoMovieResolvedPieces[] | null => {
        if (knots.length === 0) return base;
        const [own, others] = [true, false].map((isOwn) =>
          base.filter((piece) => unknowns.some(({ body }) => body === piece.body) === isOwn)) as [IAutoMovieResolvedPieces[], IAutoMovieResolvedPieces[]];
        const folded = AutoMovieKinematicsMotionFolding.fold({
          pieces: own, corrections: join([]), demand: null, tolerance: props.staging.staging.tolerance,
        });
        return folded.success ? [...folded.value, ...others] : null;
      };
      const poseIn = (movement: readonly IAutoMovieResolvedPieces[], second: number, { pose }: INear): IAutoMovieResolvedPose | null => {
        const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
        const bodies: IAutoMovieResolvedPose.IBody[] = [];
        for (const below of pose.bodies) {
          const read: IAutoMovieResolvedPose.IBody | string = unknowns.some(({ body }) => body === below.body)
            ? poseBody(props.staging, movement, below.body, second, "right", seen)
            : below;
          if (typeof read === "string") return null;
          bodies.push(read);
        }
        return { bodies };
      };
      /** Whether a pose gives the part all that it asks at a second. */
      const isServed = (pose: IAutoMovieResolvedPose, second: number, { pose: near, wanted }: INear): boolean => meetsPose(
        questionOf(props, one, { second, side: "right", near, wanted, held, passes: true }),
        pose,
        ADDITION_SHARE,
      );
      const heldAt = (second: number): ReadonlySet<string> => new Set(held.flatMap(({ body, link, interval }) =>
        (interval.start <= second && second <= interval.end ? [`${body}/${link}`] : [])));

      for (const second of bends)
        if (!(fadeStart && second === run.start) && !(fadeEnd && second === run.end)) visit(second, null);
      const evenly: readonly (readonly [number, number])[] = unknowns.length === 0 ? [] : pairsOf(bends).filter(([from, to]) => {
        const [inside, ...ends] = [(from + to) / 2, from, to].map(heldAt);
        return ends.every((end) => end.size === inside!.size && [...end].every((link) => inside!.has(link)));
      });
      const plain: readonly IAutoMovieResolvedPieces[] | null = looks.size > 0 ? readJoined() : null;
      /** Each piece that is still to look at: its solved ends, and between them the seconds that hold already. */
      let open: readonly (readonly number[])[] = evenly.flatMap(([from, to]) => {
        const inside: readonly number[] = seconds.filter((second) => from < second && second < to);
        const solved: readonly number[] = inside.filter((second) => visit(second, plain));
        return pairsOf([from, ...solved, to]).map(([a, b]) => [a, ...inside.filter((second) => a < second && second < b), b]);
      });
      while (open.length > 0) {
        const joined: readonly IAutoMovieResolvedPieces[] | null = readJoined();
        open = open.flatMap((piece) => {
          const solved: readonly number[] = pairsOf(piece).filter(([a, b]) => b - a >= 2 * props.staging.staging.tolerance.time)
            .map(([a, b]) => (a + b) / 2).filter((second) => visit(second, joined));
          return solved.length === 0 ? [] : pairsOf([piece[0]!, ...solved, piece.at(-1)!]);
        });
      }
      // Where nothing may move, the poses only tell how much of the addition is missing.
      if (knots.length === 0 || unknowns.length === 0) continue;
      raised.push(...join(told));
    }
    for (const [statement, { from, to, metres, degrees }] of missed)
      told.push(tellRaised(["statements", statement], {
        kind: "conflict",
        value: metres > 0 ? metres : degrees,
        expected: "An addition that leaves every held link and every limit as it is",
        reason: `From ${round(from)} s to ${round(to)} s the bodies follow this addition only in part, since what is held and what the rigs allow come before it. ${[
          ...(metres > 0 ? [`Up to ${round(metres)} m`] : []),
          ...(degrees > 0 ? [`${metres > 0 ? "and " : "Up to "}${round(degrees)} degrees`] : []),
        ].join(" ")} of it are missing there.`,
        fix: "Make the addition smaller, or let more joints move for its frame.",
      }));
  }
  return answerWith(raised, told);
}

/** Each two neighbours of a row. */
function pairsOf(seconds: readonly number[]): readonly (readonly [number, number])[] {
  return seconds.slice(1).map((second, index) => [seconds[index]!, second]);
}

/** Cut the time of a part where a root of it goes over to another holder. */
function holderRuns(
  { pieces }: AutoMovieKinematicsMotionAddition.IRaising,
  { interval, part }: AutoMovieKinematicsMotionAddition.IRaisedPart,
): readonly IAutoMovieMotionInterval[] {
  const { start, end } = interval;
  const cuts: readonly number[] = [
    ...new Set(
      part.unknowns.filter(({ root }) => root).flatMap(({ body }) =>
        pieces.filter((one) => one.body === body).map((one) => one.interval.start)
          .filter((second) =>
            start < second && second < end &&
            findPieces(pieces, body, second, "left")?.holder !== findPieces(pieces, body, second, "right")?.holder),
      ),
    ),
  ].sort((a, b) => a - b);
  return [start, ...cuts].map((from, index) => ({ start: from, end: cuts[index] ?? end }));
}

/** Read every body that a part needs from the finished movement, along with its exact `moved` demands. */
function readNear(
  { staging, pieces }: AutoMovieKinematicsMotionAddition.IRaising,
  { part, moved }: AutoMovieKinematicsMotionAddition.IRaisedPart,
  holders: Int32Array,
  second: number,
  side: AutoMovieCompilerSide,
  told: StagedFinding[],
): INear | null {
  const wanted: readonly AutoMovieKinematicsStatementMeasuring.IMoved[] = moved(
    second,
    side,
  );
  const bodies: ReadonlySet<number> = new Set([
    ...part.unknowns.flatMap(({ body, root }) => {
      if (!root) return [body];
      const holder: number = holders[body] ?? -1;
      const carrier: number = holder >= 0 ? (holderLink(staging, body, holder)?.body ?? -1) : -1;
      return carrier >= 0 ? [body, carrier] : [body];
    }),
    ...[...part.statements, ...wanted.map(({ statement }) => statement)].flatMap((number) => {
      const { bodies: named, frames } = staging.statements[number]!;
      return [...named, ...frames.flatMap(frameBodies)];
    }),
  ]);
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  for (const body of bodies) {
    const read: IAutoMovieResolvedPose.IBody | string = poseBody(staging, pieces, body, second, side, seen);
    if (typeof read !== "string") continue;
    told.push(tellRaised(["bodies", body], {
      kind: "missing",
      value: second,
      expected: `The place of ${staging.bodies[body]!.id} at ${round(second)} s`,
      reason: `${read} So no addition leads a frame there, and its movement passes this second.`,
      fix: "Finish the movement of this body before the additions on frames are laid over it.",
    }));
    return null;
  }
  return { pose: { bodies: [...seen.values()] }, wanted };
}

/** What one part is asked at one second. */
function questionOf(
  { staging, seconds }: AutoMovieKinematicsMotionAddition.IRaising,
  { part, costs }: AutoMovieKinematicsMotionAddition.IRaisedPart,
  { second, side, near, wanted, held, passes }: IKey,
): AutoMovieKinematicsPoseSolve.IProps {
  return {
    staging,
    part,
    second,
    side,
    seconds,
    near,
    costs,
    guess: null,
    kept: [],
    ways: [],
    moved: wanted,
    stays: held.filter(({ interval }) => interval.start <= second && second <= interval.end),
    solids: null,
    bases: null,
    habits: new Int32Array(),
    masses: [],
    reach: null,
    rates: null,
    ...(passes && { passing: Int32Array.from(part.unknowns, ({ body }) => body) }),
    rounds: ROUNDS,
  };
}

/** Solve one part at one second, and note what falls short of an addition. */
function solveKey(
  props: AutoMovieKinematicsMotionAddition.IRaising,
  one: AutoMovieKinematicsMotionAddition.IRaisedPart,
  key: IKey,
  missed: Map<number, IMissed>,
  told: StagedFinding[],
): IAutoMovieResolvedPose {
  const { second, near, wanted } = key;
  const { pose, answers } = takeStaged(AutoMovieKinematicsPoseSolve.solve(questionOf(props, one, key)), told);
  for (const { statement, outcome } of answers) {
    if (
      !wanted.some((one) => one.statement === statement) ||
      (outcome.type !== "nearest" && outcome.type !== "impossible")
    )
      continue;
    const { value, unit } = outcome.remains;
    const known: IMissed = missed.get(statement) ?? { from: second, to: second, metres: 0, degrees: 0 };
    missed.set(statement, {
      from: Math.min(known.from, second),
      to: Math.max(known.to, second),
      metres: unit === "m" ? Math.max(known.metres, Math.abs(value)) : known.metres,
      degrees: unit === "deg" ? Math.max(known.degrees, Math.abs(value)) : known.degrees,
    });
  }
  return {
    bodies: near.bodies.map(
      (one) => pose.bodies.find((other) => other.body === one.body) ?? one,
    ),
  };
}

/** Whether the movement below already meets every addition target at a border, over the piece of `length` seconds beside it. */
function isRested(
  { staging }: AutoMovieKinematicsMotionAddition.IRaising,
  { pose, wanted }: INear,
  length: number,
): boolean {
  if (wanted.length === 0) return true;
  const frames: readonly IAutoMovieResolvedFrame[] = wanted.map(
    (one) => comparedFrames(staging.statements[one.statement]!, one)[1],
  );
  const weighs: boolean = frames.some(readsMass);
  if (weighs) return false;
  const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = staging.bodies.map(
    () => null,
  );
  for (let i: number = 0; i < pose.bodies.length; ++i) {
    const one: IAutoMovieResolvedPose.IBody = pose.bodies[i]!;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: staging.bodies[one.body]!.rig,
      pose: one,
      want: {
        velocities: one.velocity !== null && one.rates !== null,
        mass: false,
      },
    });
    if (!swept.success) return false;
    links[one.body] = swept.value;
  }
  const placed = AutoMovieKinematicsFrameReading.place({
    bodies: staging.bodies,
    relations: [],
    loose: [],
    frames,
    links,
    bases: null,
    kept: [],
    tolerance: staging.staging.tolerance.distance,
  });
  if (!placed.success) return false;
  const { distance, angle } = staging.staging.tolerance;
  for (let i: number = 0; i < wanted.length; ++i) {
    const { shift, turn } = wanted[i]!;
    const { metres, degrees } = apartOver(placed.value[i]!, wanted[i]!, length);
    if ((shift && metres > ADDITION_SHARE * distance) || (turn && degrees > ADDITION_SHARE * angle)) return false;
  }
  return true;
}

/**
 * Whether one pose with one rate serves both sides of a second.
 *
 * It does where the pieces beside it would not go another way by more than an addition may miss.
 */
function isAlike(
  props: AutoMovieKinematicsMotionAddition.IRaising,
  before: INear,
  after: INear,
  length: number,
): boolean {
  return before.wanted.length === after.wanted.length &&
    before.wanted.every((one, index) => {
      const other: AutoMovieKinematicsStatementMeasuring.IMoved = after.wanted[index]!;
      return one.statement === other.statement && one.target === other.target &&
        one.shift === other.shift && one.turn === other.turn &&
        (one.velocity === null) === (other.velocity === null) && isOneFrame(props, one, other, length);
    }) &&
    isOnePose(props, before.pose, after.pose, length);
}

/** Whether two poses of the same bodies come apart by no more than an addition may miss, when one goes on with the rates of the other. */
function isOnePose(
  props: AutoMovieKinematicsMotionAddition.IRaising,
  { bodies }: IAutoMovieResolvedPose,
  { bodies: others }: IAutoMovieResolvedPose,
  length: number,
): boolean {
  const { bodies: staged, staging: { tolerance } } = props.staging;
  return bodies.length === others.length && bodies.every((one, index) => {
    const other: IAutoMovieResolvedPose.IBody = others[index]!;
    if (one.body !== other.body || !isOneFrame(props, { at: one.root, velocity: one.velocity }, { at: other.root, velocity: other.velocity }, length))
      return false;
    const { rig } = staged[one.body]!;
    return one.values.every((value, coordinate) => {
      const faster: number = Math.abs((one.rates?.[coordinate] ?? 0) - (other.rates?.[coordinate] ?? 0));
      return Math.abs(value - other.values[coordinate]!) + BEND * length * faster <=
        ADDITION_SHARE * AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance });
    });
  });
}

function isOneFrame(
  { staging: { staging: { tolerance: { distance, angle } } } }: AutoMovieKinematicsMotionAddition.IRaising,
  a: IMovingFrame,
  b: IMovingFrame,
  length: number,
): boolean {
  const { metres, degrees } = apartOver(a, b, length);
  return metres <= ADDITION_SHARE * distance && degrees <= ADDITION_SHARE * angle;
}

/** How far two frames come apart over a piece of `length` seconds, metres and degrees, when one goes on with the speed of the other. */
function apartOver(a: IMovingFrame, b: IMovingFrame, length: number): { readonly metres: number; readonly degrees: number } {
  const faster = (kind: "linear" | "angular"): number =>
    (a.velocity === null || b.velocity === null ? 0 : BEND * length * AutoMovieGeometryVector3.distance(a.velocity[kind], b.velocity[kind]));
  return {
    metres: AutoMovieGeometryVector3.distance(a.at.position, b.at.position) + faster("linear"),
    degrees: AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(a.at.rotation, b.at.rotation)) + faster("angular"),
  };
}

/** Tell what is wrong with one addition or one body. Nothing of it stops the others. */
function tellRaised(
  segments: readonly (string | number)[],
  finding: Parameters<typeof refuseWay>[1],
): StagedFinding {
  const [told] = refuseWay("AutoMovieKinematicsMotionAddition.raise", finding, segments).errors;
  return { ...told!, severity: "warning" };
}

function round(value: number): number {
  return Number(value.toPrecision(3));
}

/** How often one pose is improved. It begins at the movement below, which lies near. */
const ROUNDS: number = 20;

/** A rate that differs by `r` at the end of a cubic of `h` seconds moves it by at most this part of `r h`. */
const BEND: number = 4 / 27;

/** A frame with its speed, or `null` when that is unknown. */
type IMovingFrame = Pick<AutoMovieKinematicsStatementMeasuring.IMoved, "at" | "velocity">;

/** Acquired pose and exact `moved` demands at one `(second, side)`. */
interface INear {
  readonly pose: IAutoMovieResolvedPose;
  readonly wanted: readonly AutoMovieKinematicsStatementMeasuring.IMoved[];
}

/** One second to solve. */
interface IKey {
  readonly second: number;
  readonly side: AutoMovieCompilerSide;

  /** The movement there. */
  readonly near: IAutoMovieResolvedPose;

  /** The exact `moved` demands already read for `(second, side)`. */
  readonly wanted: readonly AutoMovieKinematicsStatementMeasuring.IMoved[];

  /** The held links of the bodies that move. */
  readonly held: AutoMovieKinematicsMotionAddition.IRaising["held"];

  /** Whether this pose holds on both sides of the second. */
  readonly passes: boolean;
}

/** What falls short of one addition. */
interface IMissed {
  readonly from: number;
  readonly to: number;
  readonly metres: number;
  readonly degrees: number;
}

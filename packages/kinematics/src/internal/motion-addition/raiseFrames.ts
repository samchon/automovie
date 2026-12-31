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
import { keepRange } from "../joint-keeping/keepRange";
import { stopSlack } from "../joint-keeping/stopSlack";
import { comparedFrames } from "../least-work/comparedFrames";
import { movementIndex } from "../least-work/movementIndex";
import { poseBody } from "../least-work/poseBody";
import { readsMass } from "../least-work/readsMass";
import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import { meetsPose } from "../pose-solve/meetsPose";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { frameBodies } from "../solve-order/frameBodies";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { takeStaged } from "../staged-answers/takeStaged";
import { ADDITION_SHARE } from "./ADDITION_SHARE";
import type { IUnprovedRaise } from "./IUnprovedRaise";
import { prepareRaiseProof } from "./prepareRaiseProof";
import { raisingSeconds } from "./raisingSeconds";

/**
 * Lead the frames of additions to their places over a finished movement.
 *
 * Each part is solved once at each of its seconds, and once more where the movement below has a
 * bend, since its rates differ there on both sides. Then the joined movement is looked at between each
 * two solved seconds, and only where it misses what is asked, that second is solved too and both halves
 * are looked at again. A miss to one side before the middle and to the other side behind it is nothing in the
 * middle, so where that serves both quarters are looked at as well. A joint that closes a limb follows no cubic,
 * so a held foot would leave its place there. A bend that was left out is seen by the same looks, so one share of the tolerance bears all of it.
 *
 * What lies between all looks is bounded by the rates of the links, where the caller bounds what is asked. A second that this finds
 * to miss is solved too, and the pieces beside it are looked at as before. What stays open is told once for each part.
 * An instant to keep is compared with the original targets again whenever a knot was added, also between two demands.
 *
 * Where a link begins or ends to be held the difference goes over from one demand to another one, so
 * only what is held is asked in between, and the frames are to be where the joined movement has them. A root whose holder changes is joined anew
 * from there, because its place is then stated in another frame.
 */
export function raiseFrames(
  props: AutoMovieKinematicsMotionAddition.IRaising,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const told: StagedFinding[] = [];
  const raised: IAutoMovieResolvedPieces[] = [];
  const solvePoseBound = AutoMovieKinematicsPoseSolve.bind({ kept: true });
  const statementBodies = new Map<number, readonly number[]>();
  const bodiesOfStatement = (number: number): readonly number[] => {
    let cached = statementBodies.get(number);
    if (cached === undefined) {
      const { bodies: named, frames } = props.staging.statements[number]!;
      const list: number[] = [];
      for (let i: number = 0; i < named.length; ++i) list.push(named[i]!);
      for (let i: number = 0; i < frames.length; ++i)
        for (const b of frameBodies(frames[i]!)) list.push(b);
      statementBodies.set(number, cached = list);
    }
    return cached;
  };
  let source: ReturnType<typeof findPieces.prepare> | undefined;
  for (const one of props.parts) {
    source ??= findPieces.prepare(props.pieces);
    const { byBody, at } = source;
    const { unknowns } = one.part;
    const passingBodies: Int32Array = Int32Array.from(unknowns, ({ body }) => body);
    const affected = new Set<number>();
    for (const { body } of unknowns) affected.add(body);
    const held: AutoMovieKinematicsMotionAddition.IRaising["held"] = props.held.filter(
      ({ body }) => affected.has(body),
    );
    const missed: Map<number, IMissed> = new Map();
    /** Times over which nothing bounds the raised movement within the tolerance. */
    const unproved: (IAutoMovieMotionInterval & { readonly statement: number })[] = [];
    /** The last pose of a run. The next one begins in it with another holder. */
    let border: { readonly second: number; readonly pose: IAutoMovieResolvedPose } | null = null;
    for (const run of holderRuns(source, one)) {
      const holders: Int32Array = new Int32Array(props.staging.bodies.length).fill(
        -1,
      );
      for (const { body } of unknowns)
        holders[body] =
          at(body, run.start, "right")?.holder ?? -1;
      const runBodiesSet: Set<number> = new Set();
      for (let i: number = 0; i < unknowns.length; ++i) {
        const { body, root } = unknowns[i]!;
        runBodiesSet.add(body);
        if (root) {
          const holder: number = holders[body] ?? -1;
          const carrier: number = holder >= 0 ? (holderLink(props.staging, body, holder)?.body ?? -1) : -1;
          if (carrier >= 0) runBodiesSet.add(carrier);
        }
      }
      for (let i: number = 0; i < one.part.statements.length; ++i)
        for (const b of bodiesOfStatement(one.part.statements[i]!)) runBodiesSet.add(b);
      const runBodies: readonly number[] = [...runBodiesSet];
      const edges = new Set(held.flatMap(({ interval }) => [interval.start, interval.end]));
      const known = new Map<number, Partial<Record<AutoMovieCompilerSide, INear>>>();
      const near = (
        second: number,
        side: AutoMovieCompilerSide,
      ): INear | null => {
        const previous = known.get(second);
        if (previous?.[side]) return previous[side];
        const result = readNear(props, one, byBody, runBodies, bodiesOfStatement, second, side, told);
        if (result && edges.has(second)) {
          if (previous) previous[side] = result;
          else known.set(second, { [side]: result });
        }
        return result;
      };
      const looks = new Set(one.looks);
      const requested: readonly number[] = [...one.keys, ...looks];
      // A look reads both sides of a second, so it finds a change of target
      // too and solves it only where the joined pose misses either side.
      if (one.bounds !== undefined) {
        const keys: ReadonlySet<number> = new Set(one.keys);
        for (const knot of one.bounds.knots) if (!keys.has(knot)) looks.add(knot);
      }
      const seconds: readonly number[] = raisingSeconds(
        run,
        requested,
        held,
        one.ramp,
        one.bounds?.knots,
      );
      const isLooked = (second: number): boolean =>
        unknowns.length > 0 && run.start < second && second < run.end && looks.has(second) &&
        !edges.has(second);
      const bends: readonly number[] = seconds.filter(
        (second) => !isLooked(second),
      );
      /** The longer of both times from a second to the bends around it. No joined piece beside it lasts longer. */
      const lengthAt = (second: number): number => {
        let lo = 0;
        let hi = bends.length;
        while (lo < hi) {
          const mid = lo + Math.floor((hi - lo) / 2);
          if (bends[mid]! < second) lo = mid + 1;
          else hi = mid;
        }
        const next = bends[lo] === second ? lo + 1 : lo;
        return Math.max(
          second - (bends[lo - 1] ?? second),
          (bends[next] ?? second) - second,
        );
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
      const fadeEnd: boolean = endNear !== null &&
        isRested(props, endNear, lengthAt(run.end));
      const knots: AutoMovieKinematicsPoseJoining.IKnot[] = [];
      /**
       * Solve the poses of a second, and tell whether there are any.
       *
       * @param joined The movement with what is joined already. Where it serves the second, or nothing can bring it nearer, none is solved.
       * @param fades Whether the second lies between two demands. Then the frames are asked to be where the joined movement has them.
       */
      const visit = (
        second: number,
        joined: readonly IAutoMovieResolvedPieces[] | null,
        fades: boolean = false,
      ): boolean => {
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
        ].map((entry, index) => (entry !== null && fades ? asJoined(joined, second, index === 0 ? "left" : "right", entry) : entry)) as [INear | null, INear | null];
        const passes: boolean = before !== null &&
          after !== null &&
          isAlike(props, before, after, lengthAt(second));
        const stood: IAutoMovieResolvedPose | null = passes && joined !== null
          ? poseIn(joined, second, "right", after!)
          : null;
        if (stood !== null && isServed(stood, second, after!)) return false;
        const solve = (
          entry: INear | null,
          side: AutoMovieCompilerSide,
        ): IAutoMovieResolvedPose | null => {
          if (entry === null) return null;
          if (unknowns.length === 0) {
            // Nothing can move, so skip the pose solver when every wanted frame is already served.
            if (entry.wanted.length === 0 || isServed(entry.pose, second, entry))
              return null;
            solveKey(props, one, { second, side, near: entry.pose, wanted: entry.wanted, held, passes }, passingBodies, solvePoseBound, missed, told);
            return null;
          }
          return solveKey(props, one, { second, side, near: entry.pose, wanted: entry.wanted, held, passes }, passingBodies, solvePoseBound, missed, told);
        };
        // Each solve ends anywhere within its share of the tolerance, so two of them would leave a jump. One pose is enough where it serves both.
        const meet = (
          own: IAutoMovieResolvedPose | null,
          entry: INear | null,
          other: IAutoMovieResolvedPose | null,
        ): IAutoMovieResolvedPose | null => {
          if (own === null || entry === null || other === null) return own;
          const one: IAutoMovieResolvedPose = standIn(other, own);
          return isServed(one, second, entry) || isOnePose(props, own, one, 0)
            ? one
            : own;
        };
        const right: IAutoMovieResolvedPose | null = meet(
          solve(after, "right"),
          after,
          border?.second === second ? border.pose : null,
        );
        const left: IAutoMovieResolvedPose | null = passes
          ? null
          : meet(solve(before, "left"), before, right);
        if (right === null && left === null) return false;
        if (second === run.end) border = { second, pose: (left ?? right)! };
        // What is held or a limit can leave less than what is asked. Then the joined pose is good enough where it brings the frames as near.
        if (stood !== null && !isServed(right!, second, after!) &&
          isServed(stood, second, { ...after!, wanted: [] }) && isAsNear(props, stood, right!, after!.wanted)) return false;
        const knot: AutoMovieKinematicsPoseJoining.IKnot = {
          second,
          before: right === null ? null : left,
          after: (right ?? left)!,
        };
        if (knots.length === 0 || knots[knots.length - 1]!.second <= second) {
          knots.push(knot);
        } else {
          let lo: number = 0;
          let hi: number = knots.length;
          while (lo < hi) {
            const mid: number = (lo + hi) >>> 1;
            if (knots[mid]!.second <= second) lo = mid + 1;
            else hi = mid;
          }
          knots.splice(lo, 0, knot);
        }
        return true;
      };
      // At a border the piece of the other holder states the root in other axes.
      const base: readonly IAutoMovieResolvedPieces[] = props.pieces.filter((
        { interval },
      ) =>
        run.start === run.end || (interval.start < run.end && run.start < interval.end));
      const join = (
        findings: StagedFinding[],
        sliceKnots: readonly AutoMovieKinematicsPoseJoining.IKnot[] = knots,
        startFade: boolean = fadeStart,
        endFade: boolean = fadeEnd,
      ): readonly IAutoMovieResolvedPieces[] =>
        takeStaged(
          AutoMovieKinematicsPoseJoining.join({
            staging: props.staging,
            base,
            unknowns,
            holders,
            knots: sliceKnots,
            ends: [
              startFade
                ? { type: "nothing", second: run.start }
                : { type: "kept" },
              endFade ? { type: "nothing", second: run.end } : { type: "kept" },
            ],
          }),
          findings,
        );
      let own: IAutoMovieResolvedPieces[] | undefined;
      const others: IAutoMovieResolvedPieces[] = [];
      /** The movement with the poses that are solved so far, as it is played: a joint rests where its curve would pass its range. */
      const readJoined = (
        openStart?: number,
        openEnd?: number,
      ): readonly IAutoMovieResolvedPieces[] | null => {
        if (knots.length === 0) return base;
        if (own === undefined) {
          own = [];
          for (const piece of base)
            (affected.has(piece.body) ? own : others).push(piece);
        }
        let sliceKnots: readonly AutoMovieKinematicsPoseJoining.IKnot[] = knots;
        let startFade: boolean = fadeStart;
        let endFade: boolean = fadeEnd;
        if (openStart !== undefined && openEnd !== undefined && knots.length > 2) {
          let lo: number = 0;
          while (lo + 1 < knots.length && knots[lo + 1]!.second <= openStart) ++lo;
          let hi: number = knots.length - 1;
          while (hi - 1 > lo && knots[hi - 1]!.second >= openEnd) --hi;
          if (lo > 0 || hi < knots.length - 1) {
            sliceKnots = knots.slice(lo, hi + 1);
            startFade = fadeStart && lo === 0;
            endFade = fadeEnd && hi === knots.length - 1;
          }
        }
        const folded = AutoMovieKinematicsMotionFolding.fold({
          pieces: own,
          corrections: join([], sliceKnots, startFade, endFade),
          demand: null,
          tolerance: props.staging.staging.tolerance,
        });
        return folded.success
          ? [
              ...folded.value.map((piece) => withinRanges(props, piece)),
              ...others,
            ]
          : null;
      };
      let joinedIndex: ReturnType<typeof movementIndex> | undefined;
      const poseIn = (
        movement: readonly IAutoMovieResolvedPieces[],
        second: number,
        side: AutoMovieCompilerSide,
        { pose }: INear,
      ): IAutoMovieResolvedPose | null => {
        const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
        const bodies: IAutoMovieResolvedPose.IBody[] = [];
        if (affected.size && joinedIndex?.pieces !== movement)
          joinedIndex = movementIndex({ pieces: movement });
        for (const below of pose.bodies) {
          const read: IAutoMovieResolvedPose.IBody | string = affected.has(below.body)
            ? poseBody(props.staging, movement, below.body, second, side, seen, undefined, joinedIndex)
            : below;
          if (typeof read === "string") return null;
          bodies.push(read);
        }
        return { bodies };
      };
      /** Ask each frame to be where the joined movement has it. */
      const asJoined = (
        movement: readonly IAutoMovieResolvedPieces[] | null,
        second: number,
        side: AutoMovieCompilerSide,
        entry: INear,
      ): INear | null => {
        const stood: IAutoMovieResolvedPose | null = movement &&
          poseIn(movement, second, side, entry);
        const placed: ReturnType<typeof placeWanted> = stood &&
          placeWanted(props, stood, entry.wanted);
        return placed &&
          { ...entry, wanted: entry.wanted.map((one, index) => ({ ...one, at: placed[index]!.at, velocity: placed[index]!.velocity })) };
      };
      /** Whether a pose gives the part all that it asks at a second. */
      const isServed = (
        pose: IAutoMovieResolvedPose,
        second: number,
        { pose: near, wanted }: INear,
      ): boolean => meetsPose(
        questionOf(props, one, {
          second,
          side: "right",
          near,
          wanted,
          held,
          passes: true,
        }, passingBodies),
        pose,
        ADDITION_SHARE,
      );
      const heldAt = (second: number): ReadonlySet<string> => new Set(held.flatMap((
        { body, link, interval },
      ) =>
        (interval.start <= second && second <= interval.end ? [`${body}/${link}`] : [])));

      for (const second of bends)
        if (
          !(fadeStart &&
          second === run.start) &&
          !(fadeEnd &&
          second === run.end)
        )
          visit(second, null);
      const endpoints = new Map(knots.map((knot) => [knot.second, knot]));
      // Where a link that begins or ends to be held leaves less than what is asked, the difference goes over to that in the piece beside it.
      const fading: (readonly [number, number])[] = [];
      const isFade = ([from, to]: readonly [number, number]): boolean => {
        if (held.length === 0) return false;
        const inside: ReadonlySet<string> = heldAt((from + to) / 2);
        return [from, to].some((end) => {
          const knot = endpoints.get(end);
          if (knot === undefined || heldAt(end).size === inside.size)
            return false;
          const entry: INear | null = near(end, "right") ?? near(end, "left");
          return entry !== null && !isServed(knot.after, end, entry);
        });
      };
      // Only a new knot changes the motion read by the next refinement.
      let joinedAt = looks.size > 0 ? knots.length : -1;
      let joined = joinedAt >= 0 ? readJoined() : null;
      let cursor = 1;
      const looked: readonly IOpenPiece[] = (unknowns.length === 0 ? [] : pairsOf(bends)).flatMap(
        ([from, to]) => {
          const fades: boolean = isFade([from, to]);
          if (fades) fading.push([from, to]);
          const pieces: IOpenPiece[] = [];
          let marks: number[] = [from];
          while (seconds[cursor]! < to) {
            const second = seconds[cursor++]!;
            marks.push(second);
            if (visit(second, joined, fades)) {
              pieces.push({ fades, seconds: marks });
              marks = [second];
            }
          }
          ++cursor;
          marks.push(to);
          pieces.push({ fades, seconds: marks });
          return pieces;
        },
      );
      /** Halve pieces until the joined movement serves every place that is looked at in them. */
      const refine = (pieces: readonly IOpenPiece[]): void => {
        let open: readonly IOpenPiece[] = pieces;
        while (open.length > 0) {
          if (joinedAt !== knots.length) {
            joinedAt = knots.length;
            let openStart: number = Infinity;
            let openEnd: number = -Infinity;
            for (let i: number = 0; i < open.length; ++i) {
              const marks = open[i]!.seconds;
              if (marks[0]! < openStart) openStart = marks[0]!;
              const lastMark = marks[marks.length - 1]!;
              if (lastMark > openEnd) openEnd = lastMark;
            }
            joined = readJoined(openStart, openEnd);
          }
          open = open.flatMap(({ fades, seconds: marks }) => {
            const solved: readonly number[] = pairsOf(marks).filter(([a, b]) => b - a >= 2 * props.staging.staging.tolerance.time)
              .flatMap(([a, b]) => {
                const solve = (shares: readonly number[]): readonly number[] => shares.map((
                  share,
                ) => a + share * (b - a)).filter((second, i, candidates) =>
                  a < second && second < b && second !== candidates[i - 1] &&
                  second - a >= props.staging.staging.tolerance.time &&
                  b - second >= props.staging.staging.tolerance.time &&
                  visit(second, joined, fades));
                const middle: readonly number[] = solve([0.5]);
                if (middle.length > 0) return middle;
                return solve([0.25, 0.75]);
              });
            return solved.length === 0 ? [] : pairsOf([marks[0]!, ...solved, marks.at(-1)!]).map((
              pair,
            ) => ({ fades, seconds: pair }));
          });
        }
      };
      refine(looked);
      const isFading = (second: number): boolean => fading.some(([from, to]) => from < second && second < to);
      /** Whether a second lies far enough from all solved ones and the borders to be solved too. */
      const isApart = (second: number): boolean => {
        const { time } = props.staging.staging.tolerance;
        if (second - run.start < time || run.end - second < time) return false;
        let lo = 0;
        let hi = knots.length;
        while (lo < hi) {
          const mid = lo + Math.floor((hi - lo) / 2);
          if (knots[mid]!.second < second) lo = mid + 1;
          else hi = mid;
        }
        return (lo === 0 || second - knots[lo - 1]!.second >= time) &&
          (lo === knots.length || knots[lo]!.second - second >= time);
      };
      /** Look at the pieces beside new solved seconds. */
      const refineBeside = (added: ReadonlySet<number>): void =>
        refine(pairsOf(secondsWithin(run, knots.map(({ second }) => second))).filter((pair) => pair.some((end) => added.has(end)))
          .map(([from, to]) => ({ fades: isFading((from + to) / 2), seconds: [from, to] })));
      const instants: readonly number[] = unknowns.length === 0 || !one.instants?.length
        ? []
        : secondsWithin(run, one.instants);
      /**
       * Compare the joined movement with the original targets at each instant to keep, and solve those that it misses.
       *
       * A knot that is solved beside an instant bends the cubic through it, so an earlier look does not
       * count. Each pass that goes on has added a knot, and an instant that is a knot stays as it is.
       */
      const keepInstants = (): void => {
        for (;;) {
          const added = new Set<number>();
          for (const second of instants)
            if (isApart(second) && visit(second, readJoined(), isFading(second))) added.add(second);
          if (added.size === 0) return;
          refineBeside(added);
        }
      };
      keepInstants();
      if (one.bounds !== undefined && unknowns.length > 0) {
        const prove = prepareRaiseProof(props, { moved: one.moved, bounds: one.bounds }, held, run, base);
        for (let round: number = 0; ; ++round) {
          const whole: readonly IAutoMovieResolvedPieces[] | null = readJoined();
          const left: readonly IUnprovedRaise[] | null = whole && prove(whole, (statement, start, end) => {
            const miss: IMissed | undefined = missed.get(statement);
            return miss !== undefined && isPartial(miss, { knots, fading }, start, end);
          });
          if (left?.length === 0) break;
          // Each further round needs a new knot, and one is solved only where the movement misses more than its share.
          const added: ReadonlySet<number> = new Set(whole === null || left === null || round === PROOF_ROUNDS
            ? []
            : left.map(({ worst }) => worst).filter((worst) => isApart(worst) && visit(worst, whole, isFading(worst))));
          if (added.size > 0) {
            refineBeside(added);
            keepInstants();
            continue;
          }
          unproved.push(...(left ?? [{ ...run, statement: near(run.start, "right")?.wanted[0]?.statement ?? -1 }]));
          break;
        }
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
    const [open] = unproved;
    if (open !== undefined) {
      const { distance, angle } = props.staging.staging.tolerance;
      const from: number = Math.min(...unproved.map(({ start }) => start));
      const to: number = Math.max(...unproved.map(({ end }) => end));
      told.push(tellRaised(open.statement === -1 ? [] : ["statements", open.statement], {
        kind: "undecided",
        value: `${from} to ${to} s`,
        expected: `A led frame and held links within ${distance} m and ${angle} degrees of their places at every second`,
        reason: `The raised movement was compared at single seconds between ${round(from)} and ${round(to)} s. No bound within the tolerance covers all of what lies between them.`,
        fix: "Lead a frame that stands on a link, make the addition slower or smaller, or allow a greater error.",
      }));
    }
  }
  return answerWith(raised, told);
}

function withinRanges(
  { staging }: AutoMovieKinematicsMotionAddition.IRaising,
  piece: IAutoMovieResolvedPieces,
): IAutoMovieResolvedPieces {
  const { rig } = staging.bodies[piece.body]!;
  return {
    ...piece,
    coordinates: piece.coordinates.map((curve, coordinate) => {
      const { least, most } = rig.coordinates[coordinate]!;
      return curve && keepRange(curve, least, most, () => false, stopSlack(rig, coordinate, staging.staging.tolerance));
    }),
  };
}

/**
 * Whether an addition is told as followed only in part somewhere in a time. What is missing at a solved second goes on
 * to the next solved one, and over the whole of a piece that goes over from one demand to another one.
 */
function isPartial(
  { from, to }: IMissed,
  { knots, fading }: {
    readonly knots: readonly AutoMovieKinematicsPoseJoining.IKnot[];
    readonly fading: readonly (readonly [number, number])[];
  },
  start: number,
  end: number,
): boolean {
  const beside = fading.filter((piece) => piece[0] <= to && from <= piece[1]);
  const first: number = Math.min(from, ...beside.map((piece) => piece[0]));
  const last: number = Math.max(to, ...beside.map((piece) => piece[1]));
  const before: number = knots.filter(({ second }) => second < first).at(-1)?.second ?? -Infinity;
  const behind: number = knots.find(({ second }) => second > last)?.second ?? Infinity;
  return start < behind && before < end;
}

/** Each two neighbours of a row. */
function pairsOf(
  seconds: readonly number[],
): readonly (readonly [number, number])[] {
  return seconds.slice(1).map((second, index) => [seconds[index]!, second]);
}

/** Cut the time of a part where a root of it goes over to another holder. */
function holderRuns(
  { byBody, at }: ReturnType<typeof findPieces.prepare>,
  { interval, part }: AutoMovieKinematicsMotionAddition.IRaisedPart,
): readonly IAutoMovieMotionInterval[] {
  const { start, end } = interval;
  const cuts: readonly number[] = [
    ...new Set(
      part.unknowns.filter(({ root }) => root).flatMap(({ body }) =>
        (byBody.get(body) ?? []).map((one) => one.interval.start)
          .filter((second) =>
            start < second && second < end &&
            at(body, second, "left")?.holder !== at(body, second, "right")?.holder),
      ),
    ),
  ].sort((a, b) => a - b);
  return [start, ...cuts].map((from, index) => ({
    start: from,
    end: cuts[index] ?? end,
  }));
}

/** Read every body that a part needs from the finished movement, along with its exact `moved` demands. */
function readNear(
  { staging, pieces }: AutoMovieKinematicsMotionAddition.IRaising,
  { moved }: AutoMovieKinematicsMotionAddition.IRaisedPart,
  byBody: ReturnType<typeof findPieces.prepare>["byBody"],
  runBodies: readonly number[],
  bodiesOfStatement: (statement: number) => readonly number[],
  second: number,
  side: AutoMovieCompilerSide,
  told: StagedFinding[],
): INear | null {
  const wanted: readonly AutoMovieKinematicsStatementMeasuring.IMoved[] = moved(
    second,
    side,
  );
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  const readOne = (body: number): boolean => {
    if (seen.has(body)) return true;
    const read: IAutoMovieResolvedPose.IBody | string = poseBody(
      staging,
      pieces,
      body,
      second,
      side,
      seen,
      undefined,
      byBody,
    );
    if (typeof read !== "string") return true;
    told.push(tellRaised(["bodies", body], {
      kind: "missing",
      value: second,
      expected: `The place of ${staging.bodies[body]!.id} at ${round(second)} s`,
      reason: `${read} So no addition leads a frame there, and its movement passes this second.`,
      fix: "Finish the movement of this body before the additions on frames are laid over it.",
    }));
    return false;
  };
  for (let i: number = 0; i < runBodies.length; ++i)
    if (!readOne(runBodies[i]!)) return null;
  for (let i: number = 0; i < wanted.length; ++i) {
    const extra: readonly number[] = bodiesOfStatement(wanted[i]!.statement);
    for (let j: number = 0; j < extra.length; ++j)
      if (!readOne(extra[j]!)) return null;
  }
  return { pose: { bodies: [...seen.values()] }, wanted };
}

const EMPTY_HABITS: Int32Array = new Int32Array(0);
const EMPTY_STAYS: readonly AutoMovieKinematicsPoseSolve.IStay[] = [];

/** What one part is asked at one second. */
function questionOf(
  { staging, seconds }: AutoMovieKinematicsMotionAddition.IRaising,
  { part, costs }: AutoMovieKinematicsMotionAddition.IRaisedPart,
  { second, side, near, wanted, held, passes }: IKey,
  passingBodies: Int32Array,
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
    stays: held.length === 0
      ? EMPTY_STAYS
      : held.filter(
          ({ interval }) => interval.start <= second && second <= interval.end,
        ),
    solids: null,
    bases: null,
    habits: EMPTY_HABITS,
    masses: [],
    reach: null,
    rates: null,
    ...(passes && { passing: passingBodies }),
    rounds: ROUNDS,
  };
}

/** Solve one part at one second, and note what falls short of an addition. */
function solveKey(
  props: AutoMovieKinematicsMotionAddition.IRaising,
  one: AutoMovieKinematicsMotionAddition.IRaisedPart,
  key: IKey,
  passingBodies: Int32Array,
  solvePoseBound: typeof AutoMovieKinematicsPoseSolve.solve,
  missed: Map<number, IMissed>,
  told: StagedFinding[],
): IAutoMovieResolvedPose {
  const { second, near, wanted } = key;
  const { pose, answers } = takeStaged(
    solvePoseBound(questionOf(props, one, key, passingBodies)),
    told,
  );
  for (const { statement, outcome } of answers) {
    if (
      !wanted.some((one) => one.statement === statement) ||
      (outcome.type !== "nearest" && outcome.type !== "impossible")
    )
      continue;
    const { value, unit } = outcome.remains;
    const known: IMissed = missed.get(statement) ??
      { from: second, to: second, metres: 0, degrees: 0 };
    missed.set(statement, {
      from: Math.min(known.from, second),
      to: Math.max(known.to, second),
      metres: unit === "m"
        ? Math.max(known.metres, Math.abs(value))
        : known.metres,
      degrees: unit === "deg"
        ? Math.max(known.degrees, Math.abs(value))
        : known.degrees,
    });
  }
  if (pose.bodies.length === 0) return near;
  if (pose.bodies.length === 1) {
    const solvedBody = pose.bodies[0]!;
    return {
      bodies: near.bodies.map((one) => (one.body === solvedBody.body ? solvedBody : one)),
    };
  }
  const byBody = new Map<number, IAutoMovieResolvedPose.IBody>();
  for (let i: number = 0; i < pose.bodies.length; ++i) {
    const one = pose.bodies[i]!;
    byBody.set(one.body, one);
  }
  return {
    bodies: near.bodies.map((one) => byBody.get(one.body) ?? one),
  };
}

/** Whether the movement below already meets every addition target at a border, over the piece of `length` seconds beside it. */
function isRested(
  props: AutoMovieKinematicsMotionAddition.IRaising,
  { pose, wanted }: INear,
  length: number,
): boolean {
  if (wanted.length === 0) return true;
  const { distance, angle } = props.staging.staging.tolerance;
  const placed: ReturnType<typeof placeWanted> = placeWanted(
    props,
    pose,
    wanted,
  );
  return placed !== null && wanted.every((one, index) => {
    const { metres, degrees } = apartOver(placed[index]!, one, length);
    return (!one.shift || metres <= ADDITION_SHARE * distance) && (!one.turn || degrees <= ADDITION_SHARE * angle);
  });
}

/** Place the frames that additions lead as a pose has them, or give `null` where it leaves one open. */
function placeWanted(
  { staging }: AutoMovieKinematicsMotionAddition.IRaising,
  pose: IAutoMovieResolvedPose,
  wanted: INear["wanted"],
): readonly AutoMovieKinematicsFrameReading.IPlaced[] | null {
  const frames: readonly IAutoMovieResolvedFrame[] = wanted.map(
    (one) => comparedFrames(staging.statements[one.statement]!, one)[1],
  );
  const mass: boolean = frames.some(readsMass);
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
        mass,
      },
    });
    if (!swept.success) return null;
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
  return placed.success ? placed.value : null;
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

/** Stand in one pose with the bodies and the rates of another one. A body that only the other one has stays as it is there. */
function standIn(
  { bodies }: IAutoMovieResolvedPose,
  rated: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  return {
    bodies: rated.bodies.map((one) => {
      const { root, values } = bodies.find(({ body }) => body === one.body) ?? one;
      return { ...one, root, values };
    }),
  };
}

/** Whether a pose leaves no frame farther from where it is wanted than another pose does, by more than an addition may miss. */
function isAsNear(
  props: AutoMovieKinematicsMotionAddition.IRaising,
  pose: IAutoMovieResolvedPose,
  other: IAutoMovieResolvedPose,
  wanted: INear["wanted"],
): boolean {
  const { distance, angle } = props.staging.staging.tolerance;
  const [here, there] = [
    placeWanted(props, pose, wanted),
    placeWanted(props, other, wanted),
  ];
  return here !== null && there !== null && wanted.every((one, index) => {
    const [own, best] = [apartOver(here[index]!, one, 0), apartOver(there[index]!, one, 0)];
    return (!one.shift || own.metres <= best.metres + ADDITION_SHARE * distance) &&
      (!one.turn || own.degrees <= best.degrees + ADDITION_SHARE * angle);
  });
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
    if (
      one.body !== other.body || !isOneFrame(props, { at: one.root, velocity: one.velocity }, { at: other.root, velocity: other.velocity }, length)
    )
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
  return metres <= ADDITION_SHARE * distance &&
    degrees <= ADDITION_SHARE * angle;
}

/** How far two frames come apart over a piece of `length` seconds, metres and degrees, when one goes on with the speed of the other. */
function apartOver(
  a: IMovingFrame,
  b: IMovingFrame,
  length: number,
): { readonly metres: number; readonly degrees: number } {
  const faster = (kind: "linear" | "angular"): number =>
    (a.velocity === null || b.velocity === null
      ? 0
      : BEND * length * AutoMovieGeometryVector3.distance(a.velocity[kind], b.velocity[kind]));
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
  const [told] = refuseWay(
    "AutoMovieKinematicsMotionAddition.raise",
    finding,
    segments,
  ).errors;
  return { ...told!, severity: "warning" };
}

function round(value: number): number {
  return Number(value.toPrecision(3));
}

/** How often one pose is improved. It begins at the movement below, which lies near. */
const ROUNDS: number = 20;

/** How often seconds are solved because the bound of the joined movement stays open around them. */
const PROOF_ROUNDS: number = 3;

/** A rate that differs by `r` at the end of a cubic of `h` seconds moves it by at most this part of `r h`. */
const BEND: number = 4 / 27;

/** A frame with its speed, or `null` when that is unknown. */
type IMovingFrame = Pick<AutoMovieKinematicsStatementMeasuring.IMoved, "at" | "velocity">;

/** Acquired pose and exact `moved` demands at one `(second, side)`. */
interface INear {
  readonly pose: IAutoMovieResolvedPose;
  readonly wanted: readonly AutoMovieKinematicsStatementMeasuring.IMoved[];
}

/** A piece of a run that is still to look at. */
interface IOpenPiece {
  /** Whether it goes over from one demand to another one. */
  readonly fades: boolean;

  /** Its solved ends, and between them the seconds that hold already. */
  readonly seconds: readonly number[];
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

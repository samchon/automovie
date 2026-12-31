import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingAimMeasure,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { walkBounds } from "../motion-measuring/walkBounds";
import { followTie } from "../stated-ties/followTie";
import { remembersTie } from "../stated-ties/remembersTie";
import { tieBegin } from "../stated-ties/tieBegin";
import { tieFaults } from "../stated-ties/tieFaults";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IMovementPart } from "./IMovementPart";
import type { IPlaceState } from "./IPlaceState";
import type { IPreparedCheck } from "./IPreparedCheck";
import type { IRequirement } from "./IRequirement";
import { coordinateFaults } from "./coordinateFaults";
import { followRound } from "./followRound";
import { freeSince } from "./freeSince";
import { keyFaults } from "./keyFaults";
import { lockFaults } from "./lockFaults";
import { measureFaults } from "./measureFaults";
import { movementParts } from "./movementParts";
import type { prepareHeldReads } from "./prepareHeldReads";
import { prepareSight } from "./prepareSight";
import { prepareStatementPose } from "./prepareStatementPose";
import type { prepareWantedPlaces } from "./prepareWantedPlaces";
import { rateFaults } from "./rateFaults";
import { statementBounds } from "./statementBounds";
import { statementFaults } from "./statementFaults";
import { touchFaults } from "./touchFaults";
import { turnCountFaults } from "./turnCountFaults";
import { velocityFaults } from "./velocityFaults";

/**
 * Say how one statement is tested over time. One that asks nothing of the movement, or that
 * does not happen, gives an empty list.
 *
 * Where an edge of a relation gives a difference some seconds to run out, the relation is
 * asked for behind them alone. What cannot be tested is named and never counts as met.
 * The distances of a clearance come with the request and are read elsewhere.
 *
 * @param prepared When the statement holds and what it reads, whatever moves.
 * @param holding Adds the holders of the bodies that it reads.
 * @param draft Writes the movement as a finished motion, once for all statements.
 * @param wantedOf Tells where a path or an addition wants its frame.
 * @param context Builds the measure context once for all measure goals of a look.
 */
export function statementRequirements(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  { interval: whole, bodies, kept, ground, plain }: IPreparedCheck.IStatement,
  holding: ReturnType<typeof prepareHeldReads>,
  draft: () => IAutoMovieStagedMotion,
  wantedOf: ReturnType<typeof prepareWantedPlaces>,
  context?: () => IMeasureContext,
): readonly IRequirement[] {
  const { staging, schedule, reads, masses } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { statement } = one;
  const list: IRequirement[] = [];
  let read: IRequirement["reads"] | undefined;
  let rolled: ReturnType<typeof followRound> | undefined;
  /** Its round side, followed once for the time of a relation and for both of its edges. */
  const rolledOf = (): ReturnType<typeof followRound> => {
    if (rolled === undefined) rolled = followRound(props, number);
    return rolled;
  };
  const add = (
    test: IRequirement["test"], interval: IAutoMovieMotionInterval = whole, anchors: readonly IAutoMovieMotionInterval[] = kept,
    more: Pick<IRequirement, "target" | "flights" | "part"> = {},
  ): void => {
    list.push({
      of: { type: "statement", statement: one.address },
      statement: number,
      bodies,
      reads: read ??= holding(reads.statements[number]!.unknowns),
      interval,
      anchors,
      test,
      ...more,
    });
  };
  const exact = (
    read: (interval: IAutoMovieMotionInterval) => IFault[],
    interval: IAutoMovieMotionInterval = whole,
    anchors: readonly IAutoMovieMotionInterval[] = [],
  ): void => {
    add(
      (asked): IFaults => ({ faults: read(asked), missing: null }),
      interval,
      anchors,
    );
  };
  const open = (
    missing: string,
    more: Pick<IRequirement, "target" | "flights" | "part"> = {},
  ): void => {
    add((): IFaults => ({ faults: [], missing }), whole, kept, more);
  };

  switch (statement.type) {
    case "relation": {
      const { begin, end } = statement;
      const asked: IAutoMovieMotionInterval = {
        start: whole.start + (begin?.over ?? 0),
        end: whole.end - (end?.over ?? 0),
      };
      if (asked.start <= asked.end)
        add((part, stands) => statementFaults(props, number, null, part, stands, rolledOf()), asked);
      if (begin?.speed !== undefined) touch("begin", begin.speed, whole.start);
      // Whoever calls it off earlier ends it without the stated parting.
      if (end?.speed !== undefined && whole.end === schedule.seconds[one.to])
        touch("end", end.speed, whole.end);
      break;
    }
    case "goal":
      if (statement.aim.type === "frame") askFrame(statement.aim);
      else askMeasure(statement.aim);
      break;
    case "keys":
      exact((asked) => keyFaults(props, number, asked));
      break;
    case "path": {
      const { course, pace } = statement;
      if (course.type !== "rate") {
        const wanted: AutoMovieKinematicsBaseChecking.IWanted | null = wantedOf(
          number,
          0,
        );
        if (wanted === null)
          open("The place to which the way leads its frame is not given.", { target: 0 });
        else add((asked, stands) => statementFaults(props, number, wanted, asked, stands), whole, kept, { target: 0 });
        break;
      }
      const walk: StatementWalk = new StatementWalk(one);
      walk.window();
      const { least: rate }: IMeasureBounds = walkBounds(
        walk,
        schedule.seconds,
        { least: course.rate },
      );
      // A rate has no end to come to, so no pace changes it but the ramps of an even one.
      const ramp: number = pace.type === "even" ? pace.ramp : 0;
      const even: IAutoMovieMotionInterval = {
        start: whole.start + ramp,
        end: whole.end - ramp,
      };
      if (even.start <= even.end)
        exact((asked) => coordinateFaults(props, number, { least: rate, most: rate }, 1, null, asked), even);
      break;
    }
    case "addition":
      // What it adds to a coordinate is part of the base already, so only a moved frame is asked for.
      for (const [target, { type }] of statement.on.entries()) {
        if (type !== "frame") continue;
        const wanted: AutoMovieKinematicsBaseChecking.IWanted | null = wantedOf(
          number,
          target,
        );
        if (wanted === null)
          open("The place that this addition gives its frame is not given.", { target });
        else add((asked, stands) => statementFaults(props, number, wanted, asked, stands), whole, kept, { target });
      }
      break;
    case "lock":
      if (statement.while !== undefined && props.opened === undefined) {
        open(
          "When the condition of this lock is true is not told, so its values are not compared.",
        );
        break;
      }
      for (
        const { start, end } of
        statement.while === undefined
          ? [whole]
          : props.opened!.flatMap((one) => (one.statement === number
              ? [one.interval]
              : []))
      ) {
        const held: IAutoMovieMotionInterval = {
          start: Math.max(whole.start, start),
          end: Math.min(whole.end, end),
        };
        if (held.start <= held.end)
          exact((asked) => lockFaults(props, number, held.start, statement.coordinates.length, asked), held, [at(held.start)]);
      }
      break;
    case "coupling": {
      const remembers: boolean = ground !== null && remembersTie(ground);
      // What it remembers can change with every second since it began.
      add(
        (asked, stands) =>
          tieFaults(
            props,
            number,
            remembers ? followTie(props, number, ground) : null,
            asked,
            ground,
            stands,
          ),
        whole,
        remembers
          ? [
              ...kept,
              {
                start: tieBegin(staging, schedule.seconds, number),
                end: whole.end,
              },
            ]
          : kept,
      );
      break;
    }
    // None of these asks for a place, a value or a rate of the movement. A condition is judged and an instant is timed.
    case "base":
    case "condition":
    case "cut":
    case "influence":
    case "instant":
    case "manner":
    case "meeting":
    case "release":
    case "replace":
    case "set":
    case "shape":
      break;
  }
  return list;

  function at(second: number): IAutoMovieMotionInterval {
    return { start: second, end: second };
  }

  function touch(edge: "begin" | "end", speed: number, second: number): void {
    add(
      () => touchFaults(props, number, edge, speed, second, rolledOf),
      at(second),
      kept,
      { part: edge },
    );
  }

  function askFrame(
    { velocity, speedTolerance, turnTolerance, turns }: AutoMovieResolvedNumbers<IAutoMovieStagingAimFrame>,
  ): void {
    let poseReader: ReturnType<typeof prepareStatementPose> | undefined;
    const readPose = (): ReturnType<typeof prepareStatementPose> => {
      poseReader ??= prepareStatementPose(props, number);
      return poseReader;
    };
    add((asked, stands) => statementFaults(props, number, null, asked, stands, undefined, readPose()));
    const hasLinear: boolean = velocity?.linear !== undefined && speedTolerance !== undefined;
    const hasAngular: boolean = velocity?.angular !== undefined && turnTolerance !== undefined;
    let sharedVelocity:
      | {
          readonly see: (second: number, side: AutoMovieCompilerSide) => IPlaceState | string;
          readonly parts: (interval: IAutoMovieMotionInterval) => readonly IMovementPart[];
        }
      | undefined;
    if (hasLinear && hasAngular) {
      const frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] = [
        one.frames[0]!,
        one.frames[1]!,
      ];
      let rawSee: ReturnType<typeof prepareSight> | undefined;
      const seenAt: Map<number, { left?: IPlaceState | string; right?: IPlaceState | string }> = new Map();
      let cachedInterval: IAutoMovieMotionInterval | undefined;
      let cachedParts: readonly IMovementPart[] | undefined;
      sharedVelocity = {
        see: (second, side) => {
          let entry = seenAt.get(second);
          if (entry !== undefined && entry[side] !== undefined) return entry[side]!;
          rawSee ??= prepareSight(props, number, frames, readPose());
          const value: IPlaceState | string = rawSee(second, side);
          if (entry === undefined) {
            entry = {};
            seenAt.set(second, entry);
          }
          entry[side] = value;
          return value;
        },
        parts: (interval) => {
          if (
            cachedParts !== undefined &&
            cachedInterval !== undefined &&
            cachedInterval.start === interval.start &&
            cachedInterval.end === interval.end
          )
            return cachedParts;
          cachedInterval = interval;
          cachedParts = movementParts(props, one, frames, [], [], interval);
          return cachedParts;
        },
      };
    }
    for (
      const [part, tolerance] of
      [
        ["linear", speedTolerance],
        ["angular", turnTolerance],
      ] as const
    ) {
      const wanted = velocity?.[part];
      if (wanted === undefined) continue;
      if (tolerance === undefined)
        open("The greatest error of the wanted speed is not stated.", { part });
      else add((asked, stands) => velocityFaults(props, number, part, wanted, tolerance, asked, stands, sharedVelocity), whole, kept, { flights: true, part });
    }
    if (turns === undefined) return;
    const frame = one.frames[1]!;
    const since: number | null = frame.type === "fixed"
      ? freeSince(masses, frame.body, whole.start)
      : null;
    if (since === null)
      open("Since when nothing holds this frame is not known, and its turns count from there.", { flights: true, part: "turns" });
    // The turns are a sum over all of their time, so a change of any second of it asks for them again.
    else add(() => turnCountFaults(props, number, turns, since, whole.start), at(whole.start), [...kept, { start: since, end: whole.start }], { flights: true, part: "turns" });
  }

  function askMeasure(
    { measure, tolerance }: AutoMovieResolvedNumbers<IAutoMovieStagingAimMeasure>,
  ): void {
    const inner = measure.type === "rate" ? measure.of : measure;
    if (inner.type === "coordinate") {
      const bounds: IMeasureBounds = statementBounds(one, schedule.seconds).get(
        null,
      )!;
      exact((asked) =>
        coordinateFaults(
          props,
          number,
          bounds,
          measure.type === "rate" ? 1 : 0,
          tolerance ?? null,
          asked,
        ),
      );
    } else if (
      measure.type === "cover" ||
      measure.type === "volume" ||
      measure.type === "comfort"
    )
      add((asked) => measureFaults(props, number, asked, draft, context));
    // No pose is solved for a force, a slip or a balance, and clearances come with the request. The report reads them all.
    else if (inner.type !== "distance" && inner.type !== "angle") return;
    else if (plain !== null)
      add((asked, stands) => rateFaults(props, number, plain, asked, stands));
    else add((asked, stands) => statementFaults(props, number, null, asked, stands));
  }
}

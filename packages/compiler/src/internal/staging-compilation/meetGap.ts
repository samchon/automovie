import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsMeetingTime } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { IFreeContact } from "./IFreeContact";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { answerWith } from "./answerWith";
import { bendsOf } from "./bendsOf";
import { bodyOfBoth } from "./bodyOfBoth";
import { earliestContact } from "./earliestContact";
import { fineTolerance } from "./fineTolerance";
import { fitCurve } from "./fitCurve";
import { limitGoer } from "./limitGoer";
import { linksApart } from "./linksApart";
import { linksOfPart } from "./linksOfPart";
import { measureGap } from "./measureGap";
import { ownersOfFrame } from "./ownersOfFrame";
import { placeFinding } from "./placeFinding";
import { prepareSolids } from "./prepareSolids";
import { secondsWithin } from "./secondsWithin";
import { stagingFinding } from "./stagingFinding";
import { standCurve } from "./standCurve";
import { wantedReach } from "./wantedReach";

/**
 * Find when a contact comes about that is no meeting of two frames of two bodies, and ask for that time.
 *
 * It serves a distance, an angle, two surfaces and a target that hangs on the body that goes there.
 * What it covers is the gap that the statement itself measures, while the target moves and who goes
 * stays where it left. Each side closes that gap at most as fast as its joints move its frame. On one
 * body only the joints between both sides count, since those above move both.
 *
 * Who goes is taken to leave without a speed towards the contact, so the time is never too short.
 * A contact that asks for metres and for degrees comes when both can be there.
 *
 * @param movement The movement of the bodies before the step, with what is stated of the step.
 * @param step The step of the body that goes there.
 * @param asked The bounds that earlier rounds have found. The contact comes no earlier than they allow.
 * @returns The bound, or `null` when nothing in the step goes there or when there is nothing to cover.
 */
export function meetGap(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  step: number,
  contact: IFreeContact,
  asked: readonly IAskedDuration[],
): IAutoMovieStagingResult<IAskedDuration | null, IAskedDuration | null> {
  const { staging, reads, schedule, steps } = timed;
  const { seconds } = schedule;
  const { tolerance } = staging.staging;
  const { statement, open } = contact;
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  const leaves: number = seconds[open.from]!;
  const interval: IAutoMovieMotionInterval = {
    start: Math.max(leaves, earliestContact(timed, contact, asked)),
    end: Math.max(leaves, seconds[open.to]!),
  };
  const [a, b]: readonly [readonly IReached[], readonly IReached[]] = [
    reachedOf(0),
    reachedOf(1),
  ];
  const { may } = reads.statements[statement]!;
  const inStep: ReadonlySet<number> = new Set(
    steps[step]!.stretches.map(({ body }) => body),
  );
  const shared: number | null = bodyOfBoth(
    a.map(({ frame }) => frame),
    b.map(({ frame }) => frame),
  );
  const sides: readonly (readonly (readonly [reached: IReached, body: number, own: IAutoMovieResolvedPart.IUnknown])[])[] =
    [goersOf(a, b), goersOf(b, a)].filter(({ length }) => length > 0);
  if (sides.length === 0) return { success: true, value: null };

  const gapAt: ReturnType<typeof measureGap> = measureGap(
    timed,
    pieces,
    statement,
  );
  const origin = { x: 0, y: 0, z: 0 };
  const findings: IPasses.IFinding[] = [];
  let last: { readonly second: number; readonly limit: Limits["limit"] } | null = null;
  for (const unit of ["m", "deg"] as const) {
    const first: ReturnType<typeof gapAt> = gapAt(
      leaves,
      leaves === 0 ? "right" : "left",
      unit,
    );
    if (!first.success) return { ...first, value: null };
    if (first.value === null) continue;
    const bounds: Limits[] = [];
    for (const side of sides) {
      const limit: IAutoMovieStagingResult<Limits> = limitSide(side, unit);
      if (!limit.success) return { ...limit, value: null };
      bounds.push(limit.value);
    }
    // A turn that nothing bounds takes no time beside a way, which says itself when nothing bounds it.
    if (
      unit === "deg" &&
      last !== null &&
      bounds.some(({ speed }) => speed === null)
    )
      continue;
    const target: IAutoMovieStagingResult<IAutoMovieStagedCurve> = trackGap(
      unit,
      first.value.left,
    );
    if (!target.success) return { ...target, value: null };
    const wants: AutoMovieKinematicsMeetingTime.IWanted | null = unit === "m" && sides.length === 1
      ? wantedReach(timed, contact)
      : null;
    const find = (
      start: number,
      end: number,
    ): ReturnType<typeof AutoMovieKinematicsMeetingTime.find> =>
      AutoMovieKinematicsMeetingTime.find({
        target: target.value,
        interval: { start, end: Math.max(start, interval.end) },
        tolerance: tolerance.time,
        goers: bounds.map(({ speed, acceleration }) => ({
          leaves,
          at: origin,
          start: 0,
          end: Math.min(end, speed ?? Infinity),
          speed,
          acceleration,
          braking: acceleration,
          detour: 1,
          wants,
        })),
      });

    let end: number = 0;
    let found: ReturnType<typeof find> = find(interval.start, end);
    for (let round: number = 0; sides.length === 1 && round < ROUNDS; ++round) {
      const there: ReturnType<typeof gapAt> = gapAt(
        found.value.second,
        found.value.second === 0 ? "right" : "left",
        unit,
      );
      if (!there.success) return { ...there, value: null };
      const faced: number = Math.max(0, there.value?.rate ?? 0);
      // Its speed may change by as much as a quarter of the tolerance allows in that of time.
      if (
        Math.abs(faced - end) * tolerance.time <=
        (unit === "m" ? tolerance.distance : tolerance.angle) / 4
      )
        break;
      end = faced;
      found = find(found.value.second, end);
    }
    const { limit }: Limits = bounds.reduce(
      (slow, next) => ((next.speed ?? Infinity) < (slow.speed ?? Infinity)
        ? next
        : slow),
    );
    if (last === null || found.value.second > last.second)
      last = { second: found.value.second, limit };
    if (!found.success)
      findings.push(...found.errors.map((error) =>
        placeFinding(staging, statement, unit === "deg" && error.kind === "missed" ? missedTurn(found.value.second, typeof error.value === "number" ? error.value : null) : { ...error, segments: [] })));
  }
  if (last === null) return { success: true, value: null };
  return answerWith<IAskedDuration | null>(
    {
      statement,
      bound: {
        from: open.from,
        to: open.moment,
        least: last.second - leaves,
        most: Infinity,
        prefers: null,
        statement: last.limit === null ? resolved.address : null,
        limit: last.limit,
      },
    },
    findings,
  );

  /** What one side of the contact brings, each solid as the ball around its link. */
  function reachedOf(side: 0 | 1): readonly IReached[] {
    if (resolved.frames.length > 1)
      return [{ frame: resolved.frames[side]!, around: 0 }];
    const { prepared: { bodies, first } } = prepareSolids(timed);
    return (resolved.sets[side]?.parts ?? []).flatMap((part) =>
      linksOfPart(staging.bodies[part.body]!.rig, part).map(
        (link): IReached => {
          const ball: number = 4 * (first[part.body]! + link);
          const [x, y, z, around] = bodies.balls.subarray(ball, ball + 4) as unknown as readonly [number, number, number, number];
          return {
            frame: {
              type: "fixed",
              body: part.body,
              link,
              site: -1,
              transform: {
                position: { x, y, z },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            around,
          };
        },
      ),
    );
  }

  /** The frames of a side that go to the other one in this step, with what may move them against it. */
  function goersOf(
    side: readonly IReached[],
    other: readonly IReached[],
  ): (typeof sides)[number] {
    return side.flatMap((reached) =>
      [...new Set(ownersOfFrame(reached.frame))].filter((body) => inStep.has(body)).flatMap(
        (body): (typeof sides)[number] => {
          const own: IAutoMovieResolvedPart.IUnknown | undefined = may.find(
            (one) => one.body === body,
          );
          if (own === undefined) return [];
          if (shared === null)
            return own.root || own.coordinates.length > 0 ? [[reached, body, own]] : [];
          const { rig } = staging.bodies[shared]!;
          const links: readonly number[] | null = linksApart(
            rig,
            [reached.frame],
            other.map(({ frame }) => frame),
          );
          const coordinates: Int32Array = links === null
            ? own.coordinates
            : own.coordinates.filter((one) =>
                links.includes(rig.coordinates[one]!.link),
              );
          return coordinates.length === 0
            ? []
            : [[reached, body, { body, root: false, coordinates }]];
        },
      ),
    );
  }

  /** The bound of the frame that goes fastest, since the nearest one of a side is any of them. */
  function limitSide(
    side: (typeof sides)[number],
    unit: "m" | "deg",
  ): IAutoMovieStagingResult<Limits> {
    let fastest: Limits | null = null;
    let acceleration: number | null = 0;
    for (const [{ frame, around }, body, own] of side) {
      const limit: IAutoMovieStagingResult<Limits> = limitGoer(
        timed,
        body,
        frame,
        [own],
        { unit, around },
      );
      if (!limit.success) return limit;
      if (
        fastest === null ||
        (limit.value.speed ??
        Infinity) > (fastest.speed ??
        Infinity)
      )
        fastest = limit.value;
      acceleration =
        acceleration === null || limit.value.acceleration === null ? null : Math.max(acceleration, limit.value.acceleration);
    }
    return { success: true, value: { ...fastest!, acceleration } };
  }

  /** The gap over the time in which the contact can come. */
  function trackGap(
    unit: "m" | "deg",
    left: number,
  ): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
    const time: IAutoMovieMotionInterval = { start: leaves, end: interval.end };
    if (time.start === time.end)
      return { success: true, value: standCurve("place", [left, 0, 0], time) };
    const fine = fineTolerance(tolerance);
    return fitCurve({
      kind: "place",
      seconds: secondsWithin(time, [...seconds, ...bendsOf(staging, pieces, staging.bodies.keys())]),
      read: (second, side) => {
        const gap: ReturnType<typeof gapAt> = gapAt(second, side, unit);
        if (!gap.success) return gap;
        return { success: true, value: { values: Float64Array.of(gap.value?.left ?? 0, 0, 0), rates: Float64Array.of(gap.value?.rate ?? 0, 0, 0) } };
      },
      tolerance: unit === "m" ? fine.distance : fine.angle,
      name: "The gap of a contact",
      // A gap has a corner where it closes and where another pair of solids comes nearest. The
      // halvings leave too little there to move the second, and the pose at that second is judged by itself.
      tell: () => {},
    });
  }

  /** A target that is out of reach by an angle. */
  function missedTurn(second: number, left: number | null): IPasses.IFinding {
    return stagingFinding({
      kind: "missed",
      segments: [],
      value: left,
      expected: `A meeting between ${interval.start} s and ${interval.end} s`,
      reason: `The target is never reached. At ${second} s about ${left === null ? "some" : Number(left.toPrecision(3))} deg are left at the greatest speed of the joints, and that second is taken.`,
      fix: "Let it leave earlier, let the target turn less or later, or give more time.",
    });
  }
}

/** How often the meeting is looked for again with the speed at which the gap grows there. */
const ROUNDS: number = 3;

/** A frame that takes part in a contact, with the metres around it that do so too. */
interface IReached {
  readonly frame: IAutoMovieResolvedFrame;
  readonly around: number;
}

type Limits = Extract<ReturnType<typeof limitGoer>, { readonly success: true }>["value"];

import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { standCurve } from "../curve-writing/standCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { stiffShape } from "../flight-timing/stiffShape";
import { turnsOfFlight } from "../flight-timing/turnsOfFlight";
import { placeStarts } from "../frame-moving/placeStarts";
import { readPose } from "../frame-moving/readPose";
import { SHORTER } from "../least-work/SHORTER";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { multiplyVariation } from "../least-work/multiplyVariation";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassGroup } from "../mass-leading/IMassGroup";
import { inertiaOf } from "../mass-leading/inertiaOf";
import { inertiaOfMasses } from "../mass-leading/inertiaOfMasses";
import type { prepareMassReaders } from "../mass-leading/prepareMassReaders";
import { isSameList } from "../piece-joining/isSameList";
import { partAt } from "../piece-joining/partAt";
import type { prepareIncoming } from "../strike-resolving/prepareIncoming";
import { struckTurnings } from "../strike-resolving/struckTurnings";
import type { BearsTurn } from "./BearsTurn";
import type { ITurn } from "./ITurn";
import type { ITurnPart } from "./ITurnPart";
import type { IUnloadedAttitudeEdge } from "./IUnloadedAttitudeEdge";
import { boundWindup } from "./boundWindup";
import { findWindups } from "./findWindups";
import { windRoot } from "./windRoot";

/**
 * Tell how the root of a body turns while its mass is moved.
 *
 * Over contacts it turns as in the movement so far, because the contacts can turn it, and winds up the
 * turning of a flight before it and behind it. In the air nothing can: it turns evenly, whatever its parts do. So it
 * leaves in the way that brings it to where it is turned when the next contact begins, with as
 * many whole turns as a goal in the air states, or else as the movement so far makes on the way there. When it is let go, its
 * momentum is given, and it goes on from the attitude at which it arrives. A flight that misses
 * something is taken as it is, with what it misses told. An impact ends a flight, and what it gives
 * begins the next one. Without any flight it turns as in the movement so far.
 *
 * A flight that is finished only in part now is led to its landing all the same, because nothing can
 * turn it later. What begins behind the last finished second is left to the step that finishes it.
 *
 * @param isHeld Whether another group holds this one at a second.
 * @param bearsTurn Whether the contacts of a phase bear a change of the turning at a second. Absent, they bear any.
 * @param incoming Impacts already resolved for the movement of this mass.
 */
export function turnRoot(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases, until }: IMassGroup,
  isHeld: (second: number) => boolean,
  bearsTurn: BearsTurn = () => true,
  incoming?: ReturnType<typeof prepareIncoming>,
  massOf?: ReturnType<typeof prepareMassReaders>,
): IAutoMovieStagingResult<ITurned> {
  const { passes, staging, schedule } = timed;
  const { gravity, tolerance } = staging.staging;
  const { id, from, to } = staging.bodies[body]!;
  const inertiaCache = new Map<string, Float64Array | null>();
  const inertiaAt = (
    phaseBodies: readonly number[],
    second: number,
    side: AutoMovieCompilerSide,
  ): Float64Array | null => {
    const key = `${Object.is(second, -0) ? "-0" : second}/${side}/${phaseBodies.join(",")}`;
    const hit = inertiaCache.get(key);
    if (hit !== undefined) return hit;
    let raw: Float64Array | null = null;
    if (massOf !== undefined) {
      const there = (massOf.turned ?? massOf)(phaseBodies)(second, side);
      if (there.success)
        raw = inertiaOfMasses(there.value.masses, there.value.pose.bodies, body);
    } else {
      const pose = readPose({ passes, staging, pieces, bodies: phaseBodies, second, side });
      if (pose.success) {
        const computed = inertiaOf(passes, staging, pose.value, body);
        if (computed.success) raw = computed.value;
      }
    }
    const valid = raw !== null && isPositiveDefiniteInertia(raw) ? raw : null;
    inertiaCache.set(key, valid);
    return valid;
  };
  const readOwn = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<ITurn> => {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: [body],
      second,
      side,
    });
    if (!pose.success) return pose;
    const { root, velocity } = pose.value.bodies[0]!;
    return {
      success: true,
      value: { rotation: root.rotation, angular: velocity!.angular },
    };
  };
  const isFree = (
    { contacts, burdens, interval: { start, end } }: IMassGroup.IPhase,
  ): boolean =>
    contacts.length === 0 && burdens.length === 0 && !isHeld((start + end) / 2);

  const struck: ReturnType<typeof struckTurnings> = struckTurnings(
    timed,
    pieces,
    body,
    incoming,
  );
  const flightInertias = new Map<ITurnPart, Float64Array | null>();
  const parts: ITurnPart[] = [];
  let by: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
  let flying: IAutoMovieVector3 | null = null;
  for (let index: number = 0; index < phases.length; ++index) {
    const first: IMassGroup.IPhase = phases[index]!;
    // The contacts before a flight that begins there still have to give it its turning. The step that finishes it tells what it misses.
    const isLater: boolean = first.interval.start >= until;
    if (
      isLater &&
      (index === 0 ||
      first.interval.start > until ||
      !isFree(first) ||
      isFree(phases[index - 1]!))
    )
      break;
    const tell: typeof passes.tell = isLater ? () => undefined : passes.tell;
    if (!isFree(first)) {
      parts.push({ interval: first.interval, by, phase: first });
      flying = null;
      continue;
    }
    // One flight lasts as long as the same bodies are in the air and nothing strikes them.
    while (
      index + 1 < phases.length && isFree(phases[index + 1]!) && isSameList(phases[index + 1]!.bodies, first.bodies) &&
      !struck.has(phases[index + 1]!.interval.start)
    ) ++index;
    const interval: IAutoMovieMotionInterval = {
      start: first.interval.start,
      end: phases[index]!.interval.end,
    };
    const isBegun: boolean = interval.start === schedule.seconds[from]!;
    const leaves: IAutoMovieStagingResult<ITurn> = readOwn(
      interval.start,
      isBegun ? "right" : "left",
    );
    if (!leaves.success) return leaves;
    const lands: IAutoMovieStagingResult<ITurn> = readOwn(interval.end, "left");
    if (!lands.success) return lands;
    const next: IMassGroup.IPhase | undefined = phases[index + 1];
    let turning: IAutoMovieVector3 | null = flying;
    if (turning === null && first === phases[0]) {
      const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
        { passes, staging },
      );
      if (!starts.success) return starts;
      turning = isBegun
        ? (starts.value.bodies.find((one) => one.body === body)?.velocity?.angular ?? { x: 0, y: 0, z: 0 })
        : leaves.value.angular;
    }
    const hit = struck.get(interval.start);
    if (hit !== undefined) {
      const before: IAutoMovieVector3 = turning ??
        AutoMovieGeometryQuaternion.rotateVector(by, leaves.value.angular);
      turning =
        hit.angular ?? AutoMovieGeometryVector3.add(before, AutoMovieGeometryQuaternion.rotateVector(by, hit.change));
    }
    // Without an attitude to arrive in it keeps the turning with which it leaves.
    if (
      turning === null &&
      next === undefined &&
      interval.end === schedule.seconds[to]!
    )
      turning =
        AutoMovieGeometryQuaternion.rotateVector(by, leaves.value.angular);

    const wanted: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      by,
      lands.value.rotation,
    );
    const asked: ReturnType<typeof turnsOfFlight> = turnsOfFlight(
      timed,
      { pieces },
      body,
      interval,
    );
    findingsOf(asked).forEach((finding) =>
      tell({
        ...finding,
        segments: ["bodies", body, ...finding.segments],
      }),
    );
    const { value: turns } = asked;
    const inertia: Float64Array | null = inertiaAt(
      first.bodies,
      interval.start,
      isBegun ? "right" : "left",
    );
    const flown: ReturnType<typeof passes.fly> = passes.fly(
      `${staging.staging.id}/${id}/${first.phase}`,
      {
        // Only the attitude is asked here. Retain the body's real inertia so torque-free Euler precession holds.
        body: { body, mass: null, shape: [stiffShape(interval.start, inertia)], solids: [] },
        gravity,
        tolerance,
        interval,
        start: {
          place: { x: 0, y: 0, z: 0 },
          attitude: AutoMovieGeometryQuaternion.multiply(by, leaves.value.rotation),
          velocity: { x: 0, y: 0, z: 0 },
          turning,
        },
        wishes:
          turning === null
            ? [
                {
                  type: "attitude",
                  statement: next?.contacts[0]?.at.relation ?? -1,
                  second: interval.end,
                  at: standCurve("attitude", [wanted.x, wanted.y, wanted.z, wanted.w], { start: interval.end, end: interval.end }),
                  turns: turns && { ...turns, axis: AutoMovieGeometryQuaternion.rotateVector(by, turns.axis) },
                },
              ]
            : [],
        outside: null,
        solids: [],
      },
    );
    findingsOf(flown).forEach((finding) =>
      tell({
        ...finding,
        segments: ["bodies", body, ...finding.segments],
      }),
    );
    const attitude: IAutoMovieStagedCurve | null = flown.value?.pieces.attitude ??
      null;
    if (attitude === null) {
      const flightPart: ITurnPart = { interval, by, phase: null };
      parts.push(flightPart);
      flightInertias.set(flightPart, inertia);
      flying = null;
      continue;
    }
    const flightPart: ITurnPart = { interval, by: attitude, phase: null };
    parts.push(flightPart);
    flightInertias.set(flightPart, inertia);
    const arrived: ITurn = readTurn(attitude, interval.end, "left");
    flying = arrived.angular;
    // One that misses its landing arrives elsewhere too, and what follows must not jump.
    if (turning !== null || !flown.success)
      by =
        AutoMovieGeometryQuaternion.multiply(arrived.rotation, AutoMovieGeometryQuaternion.inverse(lands.value.rotation));
  }

  const plainly = (
    { by: rule }: ITurnPart,
    second: number,
    side: AutoMovieCompilerSide,
    own: () => ITurn | null,
  ): ITurn | null => {
    if ("kind" in rule) return readTurn(rule, second, side);
    const now: ITurn | null = own();
    return now && {
      rotation: AutoMovieGeometryQuaternion.multiply(rule, now.rotation),
      angular: AutoMovieGeometryQuaternion.rotateVector(rule, now.angular),
    };
  };
  const ownAttitudes: readonly IAutoMovieStagedCurve[] = pieces.flatMap((one) =>
    one.body === body && one.attitude !== null ? [one.attitude] : [],
  );
  const nearestSpan = (
    timesList: readonly (readonly number[] | Float64Array)[],
    edge: number,
    dir: 1 | -1,
    limit: number,
  ): number => {
    let best: number = limit;
    for (const times of timesList) {
      for (let i: number = 0; i < times.length; ++i) {
        const dist: number = dir * (times[i]! - edge);
        if (dist > 1e-9 && dist < best) best = dist;
      }
    }
    return best;
  };
  const unloadedEdges: IUnloadedAttitudeEdge[] = [];
  const windups: ReturnType<typeof findWindups> = findWindups(timed, body, parts, {
    until, isHeld, bearsTurn,
    isStruck: (second) => struck.has(second),
    angularOf: (part, second, side) => plainly(part, second, side, () => {
      const own: IAutoMovieStagingResult<ITurn> = readOwn(second, side);
      return own.success ? own.value : null;
    })?.angular ?? null,
    pieceSpan: (part, edge, dir) => {
      const limit: number = dir > 0 ? part.interval.end - edge : edge - part.interval.start;
      return "kind" in part.by
        ? nearestSpan([part.by.times], edge, dir, limit)
        : nearestSpan(ownAttitudes.map((c) => c.times), edge, dir, limit);
    },
    onEdge: ({ second, sign, flight }) => {
      unloadedEdges.push({
        second,
        sign,
        inertia: flightInertias.get(flight) ?? null,
      });
    },
  });

  return {
    success: true,
    value: {
      bends: [
        ...parts.flatMap((part) => ("kind" in part.by ? [...part.by.times] : [])),
        ...windups.flatMap(({ edge, sign, length }) =>
          Array.from({ length: 5 }, (_, idx) => edge + sign * length * ((idx + 1) / 5)),
        ),
      ],
      unloadedEdges,
      read: (second, side, own) => {
        const part: ITurnPart = partAt(parts, second, side)!;
        const turn: ITurn = plainly(part, second, side, () => own)!;
        return part.phase === null ? turn : windRoot(windups, second, turn);
      },
      bound: (span, own) => {
        const part: ITurnPart | null = partAt(parts, span.start + (span.end - span.start) / 2, "right");
        if (part === null || span.start < part.interval.start || part.interval.end < span.end) return null;
        const { by: rule } = part;
        // The turn that lies on the movement so far stands, and does not change its rates.
        const stretch: ReturnType<typeof curveStretch> = "kind" in rule ? curveStretch(rule, span) : null;
        const turn: Float64Array | null = "kind" in rule
          ? stretch === null ? SHORTER : attitudeVariation(stretch)
          : own();
        return turn === null || part.phase === null
          ? turn
          : windups.reduce((sum, windup) => multiplyVariation(boundWindup(windup, span), sum), turn);
      },
    },
  };
}

/** The turning of a root over the time of its group. */
interface ITurned {
  /** The pose used for the mass already gives the unmodified turn on this side. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
    own: ITurn,
  ) => ITurn;

  /**
   * Bound what `read` gives over a part without a bend, or give `null` where nothing bounds it.
   *
   * @param own Bounds the unmodified turn over the same part.
   */
  readonly bound: (
    span: IAutoMovieMotionInterval,
    own: () => Float64Array | null,
  ) => Float64Array | null;

  /** Seconds at which a flight bends. */
  readonly bends: readonly number[];

  /** Unloaded borne stance edges adjacent to free flights. */
  readonly unloadedEdges: readonly IUnloadedAttitudeEdge[];
}

function isPositiveDefiniteInertia(inertia: Float64Array): boolean {
  const [xx, yy, zz, yz, zx, xy] = inertia as unknown as readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const greatest: number = Math.max(xx, yy, zz);
  if (greatest <= 0) return false;
  const det: number =
    xx * (yy * zz - yz * yz) +
    xy * (yz * zx - xy * zz) +
    zx * (xy * yz - yy * zx);
  return det > 1e-9 * greatest * greatest * greatest;
}

function readTurn(
  attitude: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): ITurn {
  const { at, velocity } = readFrameCurves(
    standCurve("place", [0, 0, 0], { start: second, end: second }),
    attitude,
    second,
    side,
  );
  return { rotation: at.rotation, angular: velocity.angular };
}

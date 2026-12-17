import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type {
  IAutoMovieArticulatedRigReader,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionInterval,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravel,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareBandTravel } from "./prepareBandTravel";
import { prepareCarriedTravel } from "./prepareCarriedTravel";
import { prepareDriveTravel } from "./prepareDriveTravel";
import { type IMovementRig, prepareMovementRig } from "./prepareMovementRig";
import { prepareRateTravel } from "./prepareRateTravel";
import { prepareRollTravel } from "./prepareRollTravel";
import { prepareStrideTravel } from "./prepareStrideTravel";
import { prepareSwayTravel } from "./prepareSwayTravel";
import { prepareSwingTravel } from "./prepareSwingTravel";
import { prepareTrailTravel } from "./prepareTrailTravel";
import { prepareWaveTravel } from "./prepareWaveTravel";
import { prepareWingsTravel } from "./prepareWingsTravel";

/**
 * How closely a joint's next move must begin at the value its last one left.
 * Every profile lands on its end value to rounding.
 */
const JOIN: number = 1e-9;

/** Poses read between consecutive ends of the moves. */
const GRID: number = 32;

/** Every joint an entity drives, and what its travels publish. */
export interface IMovementTravels {
  /** The film seconds of the travels' own clocks; null without one. */
  readonly span: IAutoMovieMotionInterval | null;

  /** Their cues in time order. */
  readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];

  /** Their cycles in declared order. */
  readonly cycles: readonly IAutoMovieMotionCycle[];

  /** Each driven joint's value at a film second, by link. */
  readonly values: (t: number) => Readonly<Record<string, number>>;

  /** The root's frame in the course's frame; none when no body wave turns it. */
  readonly lead: NonNullable<IMovementTravel["lead"]> | undefined;

  /** World frames of the parts without a rig; empty to show the root. */
  readonly parts: NonNullable<IMovementTravel["parts"]>;
}

/**
 * Prepare every joint an entity drives.
 *
 * Each declared travel has its own service. The joints are then read together,
 * because a rig's limits, couplings and interlocks bind the whole pose. A joint
 * whose values stay within its limit needs no reading. Otherwise the rig reads
 * the pose between the moves' ends, and a pose it refuses leaves the motion up to
 * the last pose it admitted.
 *
 * @param movement The moved entity and its travels.
 * @param root The root's prepared motion.
 * @param span The film seconds of a travel that has no clock of its own.
 * @param start The film second the root's still frame is read at.
 * @param location Where a finding lies.
 * @returns The joints, or every travel's findings with the motion that plays.
 */
export function prepareMovementTravels(
  movement: IAutoMovieMotionMovementEntity,
  root: IMovementRoot,
  span: IAutoMovieMotionInterval,
  start: number,
  location: IMovementRig["location"],
): MovementResult<IMovementTravels> {
  const { entity, travels = [], course }: IAutoMovieMotionMovementEntity = movement;
  const rig: IMovementRig = prepareMovementRig(entity, location);
  const errors: MovementError[] = [];
  const warnings: MovementError[] = [];
  const lists: Map<string, IMovementMove[]> = new Map();
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  const cycles: IAutoMovieMotionCycle[] = [];
  const spans: IAutoMovieMotionInterval[] = [];
  const parts: NonNullable<IMovementTravel["parts"]>[number][] = [];
  let lead: IMovementTravel["lead"];

  if (course?.type === "sail" && course.boom !== undefined)
    add(swingBoom(course.boom));
  // A wheel rolls over what its slide travels, so the slides stand first.
  for (const rolling of [false, true])
    for (const [i, travel] of travels.entries())
      if ((travel.type === "roll") === rolling)
        add(prepare(travel, `$input.travels[${i}]`));
  if (errors.length !== 0)
    return {
      success: false,
      value: null,
      errors,
      ...(warnings.length === 0 ? {} : { warnings }),
    };

  instants.sort((a, b): number => a.time - b.time);
  const moves: IMovementMove[] = [...lists.values()].flat();
  for (const move of moves)
    if (move.start !== -Infinity || move.end !== Infinity) spans.push(move);
  const readers: ReadonlyMap<string, (t: number) => number> = new Map(
    [...lists].map(([link, list]) => [link, prepareReader(list)]),
  );
  const joined: IMovementTravels = {
    span:
      spans.length === 0
        ? null
        : {
            start: Math.min(...spans.map((own): number => own.start)),
            end: Math.max(...spans.map((own): number => own.end)),
          },
    instants,
    cycles,
    lead,
    parts,
    values: (t: number): Readonly<Record<string, number>> =>
      Object.fromEntries([...readers].map(([link, read]) => [link, read(t)])),
  };
  const checked: ReturnType<typeof check> = check();
  if (checked === undefined)
    return {
      success: true,
      value: joined,
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  const { until, findings }: NonNullable<ReturnType<typeof check>> = checked;
  return {
    success: false,
    errors: findings,
    ...(warnings.length === 0 ? {} : { warnings }),
    value:
      until === undefined
        ? null
        : {
            ...joined,
            cycles: [],
            instants: instants.filter(({ time }): boolean => time <= until),
            values: (t: number): Readonly<Record<string, number>> =>
              joined.values(Math.min(t, until)),
          },
  };

  function prepare(
    travel: IAutoMovieMotionTravel,
    path: string,
  ): MovementResult<IMovementTravel> {
    switch (travel.type) {
      case "band":
        return prepareBandTravel(travel, path, rig);
      case "held":
      case "planted":
      case "rotors":
        return prepareCarriedTravel(travel, path, rig, root);
      case "lever":
      case "recoil":
      case "track":
        return prepareDriveTravel(travel, path, rig, instants);
      case "rate":
        return prepareRateTravel(travel, path, rig, root, span);
      case "roll": {
        const list: readonly IMovementMove[] = lists.get(travel.along) ?? [];
        return prepareRollTravel(
          travel,
          path,
          rig,
          instants,
          list,
          list.length === 0 ? (): number => 0 : prepareReader(list),
        );
      }
      case "stride":
        return prepareStrideTravel(travel, path, rig);
      case "sway":
        return prepareSwayTravel(travel, path, rig, root, start);
      case "swing":
        return prepareSwingTravel(travel, path, rig);
      case "trail":
        return prepareTrailTravel(travel, path, rig, root);
      case "wave":
        return prepareWaveTravel(travel, path, rig, entity, root);
      case "wings":
        return prepareWingsTravel(travel, path, rig, span);
    }
  }

  /** The boom swings about the hull's +Y, and its angle is positive to the left. */
  function swingBoom(link: string): MovementResult<IMovementTravel> {
    const path: string = "$input.course.boom";
    const joint = rig.joint(link, ["revolute", "continuous"], path);
    if (!joint.success) return joint;
    const { boom }: IMovementRoot = root;
    const still: boolean = root.span === null;
    const angle: number = -boom!(start);
    return {
      success: true,
      value: {
        moves: [
          {
            link,
            path,
            start: root.span?.start ?? -Infinity,
            end: root.span?.end ?? Infinity,
            settled: root.span?.end ?? Infinity,
            // While it crosses, its angle is known only to be one.
            range: still
              ? { minimum: angle, maximum: angle }
              : { minimum: -180, maximum: 180 },
            at: (t: number): number => -boom!(t),
          },
        ],
      },
    };
  }

  /** Add one travel's moves after the ones its links already have. */
  function add(result: MovementResult<IMovementTravel>): void {
    warnings.push(...(result.warnings ?? []));
    if (!result.success) {
      errors.push(...result.errors);
      return;
    }
    const { value }: typeof result = result;
    for (const move of value.moves ?? []) {
      const list: IMovementMove[] = lists.get(move.link) ?? [];
      const last: IMovementMove | undefined = list[list.length - 1];
      if (last !== undefined) {
        const refused: MovementError | undefined = follow(last, move);
        if (refused !== undefined) errors.push(refused);
      }
      list.push(move);
      lists.set(move.link, list);
    }
    for (const instant of value.instants ?? [])
      if (!instants.some((own) => own.name === instant.name && own.time === instant.time))
        instants.push(instant);
    cycles.push(...(value.cycles ?? []));
    parts.push(...(value.parts ?? []));
    if (value.span !== undefined) spans.push(value.span);
    lead ??= value.lead;
  }

  /** A joint's next move begins after the last one, where it left the joint. */
  function follow(last: IMovementMove, next: IMovementMove): MovementError | undefined {
    const { link, path }: IMovementMove = next;
    if (next.start < last.end)
      return refuseMovement(
        {
          kind: "temporal",
          path,
          value: next.start,
          feasible: { kind: "range", minimum: last.end, maximum: null, unit: "s" },
          expected: "a move after the link's last one has ended",
          reason: `Two travels move ${link} at once.`,
          fix: "Begin each move of a link after the one before it ends.",
          location: { ...location, filmTime: next.start },
        },
        null,
      ).errors[0];
    const left: number = last.at(last.end);
    const first: number = next.at(next.start);
    if (Math.abs(first - left) > JOIN * Math.max(1, Math.abs(left)))
      return refuseMovement(
        {
          kind: "range",
          path,
          value: first,
          feasible: { kind: "range", minimum: left, maximum: left, unit: "" },
          expected: "the value the link's last move ends at",
          reason: `${link} would jump from ${left} to ${first}.`,
          fix: "Begin each move at the value the one before it ends at.",
          location: { ...location, filmTime: next.start },
        },
        null,
      ).errors[0];
    return undefined;
  }

  /** Read the whole rig where no move proves its own range. */
  function check():
    | { readonly until: number | undefined; readonly findings: readonly MovementError[] }
    | undefined {
    const { reader }: IMovementRig = rig;
    if (reader === undefined || moves.length === 0) return undefined;
    let proven: boolean = true;
    for (const { joint } of rig.bones.values())
      if (
        joint.type !== "fixed" &&
        joint.type !== "spherical" &&
        (joint.coupling !== undefined || joint.interlock !== undefined)
      )
        proven = false;
    for (const { link, path, start, end, range } of moves) {
      const joint = rig.bones.get(link)!.joint;
      if (range === null || !(joint.type === "revolute" || joint.type === "prismatic"))
        continue;
      const { min, max } = joint.limit;
      if (range.minimum >= min && range.maximum <= max) continue;
      proven = false;
      // A move without a clock passes through its whole range.
      if (start === -Infinity && end === Infinity)
        return {
          until: undefined,
          findings: refuseMovement(
            {
              kind: "rom",
              path,
              value: range.minimum < min ? range.minimum : range.maximum,
              feasible: {
                kind: "range",
                minimum: min,
                maximum: max,
                unit: joint.type === "revolute" ? "deg" : "m",
              },
              expected: "values within the joint's limit",
              reason: `The travel leaves the range of ${link}.`,
              fix: "Keep the travel within the joint's limit.",
              location,
            },
            null,
          ).errors,
        };
    }
    const order: number[] = reader.bones.flatMap((bone, at): number[] =>
      readers.has(bone) ? [at] : [],
    );
    const demand: IAutoMovieArticulatedRigReader.IDemand = reader.demand([]);
    const opening: number = joined.span?.start ?? start;
    const ends: number[] = [
      ...new Set(
        proven
          ? [opening]
          : [opening, ...moves.flatMap(({ start, settled }): number[] => [start, settled])],
      ),
    ]
      .filter(Number.isFinite)
      .sort((a, b): number => a - b);
    let until: number | undefined;
    for (const [k, from] of ends.entries()) {
      const to: number = ends[k + 1] ?? from;
      const pieces: number = to > from ? GRID : 1;
      for (let step: number = 0; step < pieces; ++step) {
        const t: number = from + ((to - from) * step) / pieces;
        const read: IAutoMovieArticulatedRigReader.IScalarResult =
          locateMovementFindings(
            demand.read(
              undefined,
              undefined,
              reader.bones.map((bone): number | undefined => readers.get(bone)?.(t)),
              order,
            ),
            "$input",
            { ...location, filmTime: t },
          );
        if (!read.success) return { until, findings: read.errors };
        until = t;
      }
    }
    return undefined;
  }
}

/** Read the move a joint is on: the last that has begun, or its first. */
function prepareReader(list: readonly IMovementMove[]): (t: number) => number {
  const first: IMovementMove = list[0]!;
  if (list.length === 1) return first.at;
  const after: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    list.length,
    (i: number): number => list[i]!.start,
  );
  return (t: number): number => (list[after(t) - 1] ?? first).at(t);
}

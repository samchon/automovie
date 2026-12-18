import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionInterval,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravel,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareBandTravel } from "./prepareBandTravel";
import { prepareCarriedTravel } from "./prepareCarriedTravel";
import { prepareDriveTravel } from "./prepareDriveTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import { type IMovementReader, prepareMovementReader } from "./prepareMovementReader";
import { type IMovementRig, prepareMovementRig } from "./prepareMovementRig";
import { prepareRateTravel } from "./prepareRateTravel";
import { prepareRollTravel } from "./prepareRollTravel";
import { prepareStrideTravel } from "./prepareStrideTravel";
import { prepareSwayTravel } from "./prepareSwayTravel";
import { prepareSwingTravel } from "./prepareSwingTravel";
import { prepareTrailTravel } from "./prepareTrailTravel";
import { prepareWaveTravel } from "./prepareWaveTravel";
import { prepareWingsTravel } from "./prepareWingsTravel";
import { type IMovementJointsRefusal, proveMovementJoints } from "./proveMovementJoints";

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

  /** The one wind its sways bend in, as the first authored it; none without a sway. */
  readonly wind: IAutoMovieWind | undefined;
}

/**
 * Prepare every joint an entity drives.
 *
 * Each declared travel has its own service. The joints are then read together,
 * because a rig's limits, couplings and interlocks bind the whole pose
 * (`proveMovementJoints`). A rig that cannot play them all keeps the motion up to
 * the last second it is proven at.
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
  let wind: IAutoMovieWind | undefined;

  if (course?.type === "sail" && course.boom !== undefined)
    add(swingBoom(course.boom), "$input.course.boom");
  // A wheel rolls over what its slide travels, so the slides stand first.
  for (const rolling of [false, true])
    for (const [i, travel] of travels.entries())
      if ((travel.type === "roll") === rolling)
        add(prepare(travel, `$input.travels[${i}]`), `$input.travels[${i}]`);
  if (errors.length !== 0)
    return {
      success: false,
      value: null,
      errors,
      ...(warnings.length === 0 ? {} : { warnings }),
    };

  instants.sort((a, b): number => a.time - b.time);
  for (const move of [...lists.values()].flat())
    if (move.start !== -Infinity || move.end !== Infinity) spans.push(move);
  const readers: ReadonlyMap<string, IMovementReader> = new Map(
    [...lists].map(([link, list]) => [link, prepareMovementReader(list)]),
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
    wind,
    values: (t: number): Readonly<Record<string, number>> =>
      Object.fromEntries([...readers].map(([link, { at }]) => [link, at(t)])),
  };
  const checked: IMovementJointsRefusal | undefined =
    entity === undefined || readers.size === 0
      ? undefined
      : proveMovementJoints(entity, rig, lists, readers, joined.span?.start ?? start);
  if (checked === undefined)
    return {
      success: true,
      value: joined,
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  const { until, findings }: IMovementJointsRefusal = checked;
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
      case "roll":
        return prepareRollTravel(travel, path, rig, instants, lists.get(travel.along) ?? []);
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
    const { boom, span: turn }: IMovementRoot = root;
    const at = (t: number): number => -boom!(t);
    const begin: number = turn?.start ?? -Infinity;
    const end: number = turn?.end ?? Infinity;
    return {
      success: true,
      value: {
        moves: [
          {
            link,
            path,
            start: begin,
            end,
            settled: end,
            at,
            // It swings in to the centreline and out again on the other side.
            reach: prepareMovementReach(
              at,
              begin,
              end,
              root.instants
                .filter(({ name }): boolean => name === "boom crosses")
                .map(({ time }): number => time),
            ),
          },
        ],
      },
    };
  }

  /** Add one travel's moves after the ones its links already have. */
  function add(result: MovementResult<IMovementTravel>, path: string): void {
    warnings.push(...(result.warnings ?? []));
    if (!result.success) {
      errors.push(...result.errors);
      return;
    }
    const { value }: typeof result = result;
    if (value.wind !== undefined) {
      if (wind === undefined) wind = value.wind;
      else if (!sameValue(wind, value.wind))
        errors.push(
          refuseMovement(
            {
              kind: "physics",
              path: `${path}.wind`,
              value: value.wind,
              expected: "the wind every other sway of the movement bends in",
              reason: "One movement bends in one wind, and this sway names another.",
              fix: "Give every sway of the movement the same wind, or move the plants in separate movements.",
              location,
            },
            null,
          ).errors[0]!,
        );
    }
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
    const slides: boolean = rig.bones.get(link)!.joint.type === "prismatic";
    // A smaller step is finer than a frame resolves.
    const step: number = slides
      ? AutoMovieCoreFilmTolerance.REFINEMENT
      : AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;
    if (!(Math.abs(first - left) <= step))
      return refuseMovement(
        {
          kind: "range",
          path,
          value: first,
          feasible: {
            kind: "range",
            minimum: left - step,
            maximum: left + step,
            unit: slides ? "m" : "deg",
          },
          expected: "the value the link's last move ends at",
          reason: `${link} would jump from ${left} to ${first}.`,
          fix: "Begin each move at the value the one before it ends at.",
          location: { ...location, filmTime: next.start },
        },
        null,
      ).errors[0];
    return undefined;
  }
}

/** Whether two authored values are equal field by field: numbers, strings, arrays and plain objects. */
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys: string[] = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(
    (key: string): boolean =>
      Object.hasOwn(b, key) &&
      sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
  );
}

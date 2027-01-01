import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { locateStatement } from "../finding-placing/locateStatement";
import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import { sumAdded } from "../frame-adding/sumAdded";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import type { ITimed } from "../leg-solving/ITimed";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { foldCurve } from "../least-work/foldCurve";
import { knotCurve } from "../least-work/knotCurve";
import { nameSecond } from "../staging-opening/nameSecond";
import { unitOf } from "../staging-opening/unitOf";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { prepareKeyed } from "./prepareKeyed";
import { sharePace } from "./sharePace";

/**
 * Lay coordinates from key to key by the pace that their row of keys states.
 *
 * What the solve found at the seconds of the keys is given as a base of the body alone, so a
 * pace runs between wanted values as it runs between stated ones. A target between two keys takes
 * the rate that the row has there, so it does not change the way. Behind the last key a
 * coordinate that still moves runs on as its pace leads it.
 *
 * Where a target gives a key its rate, because the end that the coordinate moves has a stated speed there, the
 * share at which the pace passes that key follows from the rate. Every other key keeps the stated share.
 *
 * Keys that cannot follow each other by their pace in the time between them are told, and are
 * met in that time all the same.
 *
 * @param props.now The body at the first key, with the rates that are there, without additions.
 * @param props.added What lies over the answer. A stated rate is that of the sum.
 * @param props.until The second to which the answer reaches.
 * @param props.targets The targets behind the first key, in order of time, without additions.
 * @param props.part What the name of the answer ends with.
 */
export function layKeys(
  { passes, staging, schedule, replay, names }: Pick<ITimed, "passes" | "staging" | "schedule" | "replay" | "names">,
  props: {
    readonly statement: number;
    readonly coordinates: readonly number[];
    readonly now: IAutoMovieResolvedPose.IBody;
    readonly added: Pick<IAddedLayer, "pieces" | "parts">;
    readonly start: number;
    readonly until: number;
    readonly targets: readonly IPosedTarget[];
    readonly part: string;
  },
): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { now, start, until, targets } = props;
  const resolved: IAutoMovieResolvedStatement = staging.statements[props.statement]!;
  const { address, location } = resolved;
  const { pace } = resolved.statement as Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "keys" }>;
  const prepared = prepareKeyed(resolved, schedule.seconds);
  const first = new Map<number, (typeof prepared.keys)[number]["use"]>();
  for (const { use } of prepared.keys) {
    for (const coordinate of use.coordinates)
      if (!first.has(coordinate)) first.set(coordinate, use);
  }
  const wants = new Map<number, ReturnType<typeof prepared.read>>();
  const added = new Map<number, ReturnType<typeof sumAdded>>();
  const rateAt = (second: number, coordinate: number): number | null => {
    let row = wants.get(second);
    if (!row) {
      row = prepared.read(second);
      wants.set(second, row);
    }
    const rate = row.get(coordinate)?.rate;
    if (rate === undefined || rate === null) return null;
    if (!added.has(second))
      added.set(second, sumAdded(props.added, now.body, second, second === start ? "right" : "left"));
    return rate - (added.get(second)?.rates[coordinate] ?? 0);
  };
  const poses = targets.map(({ knot }) =>
    (knot.before ?? knot.pose).bodies.find((one) => one.body === now.body)!);
  // An independent row with every tangent stated and no continuation
  // gives the same Hermite pieces as a base, one per coordinate and gap.
  // Keep the usual base findings when this clock cannot represent a piece.
  const rig = staging.bodies[now.body]!.rig;
  if (pace.type === "keyed" && props.coordinates.length > 0 && passes.isTied &&
    targets.at(-1)?.second === until &&
    targets.every(({ second }, index) => second > (index === 0 ? start : targets[index - 1]!.second)) &&
    props.coordinates.every((axis) =>
      !passes.isTied!(rig, axis) && prepared.hasRate(start, axis) &&
      rateAt(start, axis) === 0 && rateAt(until, axis) === 0 &&
      targets.every(({ second }) => prepared.hasRate(second, axis) && rateAt(second, axis) !== null))) {
    const coordinates: (IAutoMovieStagedCurve | null)[] = new Array(now.values.length).fill(null);
    const still = now.values.slice();
    let unsupported = false;
    for (const axis of props.coordinates) {
      const curve = knotCurve("scalar", [
        { second: start, value: [now.values[axis]!], rate: [rateAt(start, axis)!] },
        ...targets.map(({ second }, index) => ({
          second,
          value: [poses[index]!.values[axis]!],
          rate: [rateAt(second, axis)!],
        })),
      ], undefined, {
        tolerance: coordinateTolerance(rig, axis, staging.staging.tolerance),
        unsupported: () => { unsupported = true; },
      });
      if (unsupported) break;
      const way = foldCurve(curve);
      if (way instanceof Float64Array) still[axis] = way[0]!;
      else coordinates[axis] = way;
    }
    if (!unsupported)
      return { success: true, value: {
        body: 0, interval: { start, end: until }, holder: -1, place: null, attitude: null,
        coordinates, still,
      } };
  }
  const hasRates = poses.some((one) => one.rates !== null);

  /** The rate with which an eased pace passes a key at its own share. The rate at the key before runs out evenly beside the way. */
  const sharedRate = (
    { peak = 0.5, passes: share = 1 }: { readonly peak?: number; readonly passes?: number },
    way: number,
    left: number,
    time: number,
  ): number | null => {
    const step: ReturnType<typeof passes.shapeStep> = passes.shapeStep({
      peak,
      meets: { type: "share", share },
    });
    return step.success
      ? (step.value.product * (way - (left * time) / 2)) / time
      : null;
  };

  const body = staging.bodies[now.body]!;
  const { start: _start, ...declared } = staging.staging.bodies[now.body]!;
  const at = { type: "instant", id: "" } as const;
  const bases: readonly IAutoMovieResolvedStatement[] = props.coordinates.map((
    coordinate,
  ) => {
    const { of, axis } = body.rig.coordinates[coordinate]!;
    const own: typeof pace = sharePace(pace, first.get(coordinate)!, coordinate);
    // Where a target states a rate, each key gets the one of its share, because the pace states one share for all of them.
    const asked = own.type === "eased" && own.passes !== undefined && hasRates ? own : null;
    const states: (readonly [value: number, rate: number | null])[] = [
      [now.values[coordinate]!, rateAt(start, coordinate)],
    ];
    for (const [index, target] of targets.entries()) {
      const { values, rates } = poses[index]!;
      const value: number = values[coordinate]!;
      // A later solve can supply a resting pose beyond the row. The incoming
      // tangent of a stated key still belongs to the row that ends there.
      const stated: number | null = prepared.hasRate(target.second, coordinate)
        ? rateAt(target.second, coordinate)
        : rates?.[coordinate] ?? rateAt(target.second, coordinate);
      const [last, left] = states[index]!;
      states.push([value, stated ?? (asked === null
        ? null
        : sharedRate(asked, value - last, left ?? now.rates?.[coordinate] ?? 0, target.second - (index === 0 ? start : targets[index - 1]!.second)))]);
    }
    return {
      address,
      location,
      statement: {
        type: "base",
        id: "",
        location,
        body: body.id,
        during: { type: "interval", from: at, to: at },
        pace: asked === null ? own : { type: "eased", ...(asked.peak === undefined ? {} : { peak: asked.peak }) },
        keys: states.map(([value, rate]) => ({
          at,
          values: [{ of, ...(axis === null ? {} : { axis }), value, ...(rate === null ? {} : { rate }) }],
        })),
      },
      from: 0,
      to: 1,
      cuts: new Int32Array(0),
      frames: [],
      bodies: Int32Array.of(0),
      sets: [],
      statements: new Int32Array(0),
      // Both ends of the base, the first key, and the targets behind it.
      moments: Int32Array.of(0, 1, 0, ...targets.map((_, index) => 2 + index)),
      coordinates: states.map(() => ({ body: 0, coordinates: Int32Array.of(coordinate), shares: null })),
      rank: null,
    };
  });

  // At a shared key the outgoing row has its own tangent. An unstated
  // departure still carries the rate from the incoming movement.
  const isFirst: boolean = start === schedule.seconds[body.from];
  const rates: Float64Array = now.rates?.slice() ??
    new Float64Array(now.values.length);
  for (const coordinate of props.coordinates) {
    if (!isFirst && !prepared.hasRate(start, coordinate)) continue;
    const rate: number | null = rateAt(start, coordinate);
    if (rate !== null) rates[coordinate] = rate;
  }
  const laid = passes.layBase(
    `${unitOf(staging, props.statement)}/${nameSecond({ staging, schedule, replay, names }, start)}/${props.coordinates.join()}${props.part}`,
    {
      staging: {
        ...staging,
        staging: { ...staging.staging, bodies: [declared], statements: [] },
        bodies: [
          {
            ...body,
            // What follows through a coupling was solved with the keys and is laid by itself.
            rig: { ...body.rig, couplings: [] },
            start: {
              in: WORLD_FRAME,
              place: now.root,
              values: now.values,
              rates,
              velocity: null,
            },
            from: 0,
            to: 1,
          },
        ],
        moments: [],
        durations: [],
        statements: bases,
        choices: [],
        cycles: [],
      },
      schedule: { seconds: Float64Array.of(start, until, ...targets.map((
        { second },
      ) => second)), phases: [], missed: [] },
      carried: [],
      ...(passes.requestedSecond === undefined ? {} : { instants: [passes.requestedSecond] }),
    },
  );
  // The base was made here, so no place in it is one of the author.
  const findings = findingsOf(laid);
  if (findings.length > 0) {
    const here = locateStatement(staging.staging.statements, address);
    for (const finding of findings) passes.tell({ ...finding, segments: here });
  }
  return { success: true, value: laid.value[0]! };
}

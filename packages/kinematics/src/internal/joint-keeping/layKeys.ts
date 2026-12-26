import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { locateStatement } from "../finding-placing/locateStatement";
import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import { sumAdded } from "../frame-adding/sumAdded";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import type { ITimed } from "../leg-solving/ITimed";
import { nameSecond } from "../staging-opening/nameSecond";
import { unitOf } from "../staging-opening/unitOf";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { keyedAt } from "./keyedAt";
import { listKeys } from "./listKeys";
import { sharePace } from "./sharePace";

/**
 * Lay coordinates from key to key by the pace that their row of keys states.
 *
 * What the solve found at the seconds of the keys is given as a base of the body alone, so a
 * pace runs between wanted values as it runs between stated ones. A target between two keys takes
 * the rate that the row has there, so it does not change the way. Behind the last key a
 * coordinate that still moves runs on as its pace leads it.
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
  { passes, staging, schedule }: Pick<ITimed, "passes" | "staging" | "schedule">,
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
  const keys: ReturnType<typeof listKeys> = listKeys(resolved);
  const rateAt = (second: number, coordinate: number): number | null => {
    const rate: number | null = keyedAt(resolved, schedule.seconds, second).get(coordinate)?.rate ?? null;
    return rate === null
      ? null
      : rate - (sumAdded(props.added, now.body, second, "left")?.rates[coordinate] ?? 0);
  };

  const body = staging.bodies[now.body]!;
  const { start: _start, ...declared } = staging.staging.bodies[now.body]!;
  const at = { type: "instant", id: "" } as const;
  const bases: readonly IAutoMovieResolvedStatement[] = props.coordinates.map((
    coordinate,
  ) => {
    const { of, axis } = body.rig.coordinates[coordinate]!;
    const states: readonly (readonly [value: number, rate: number | null])[] = [
      [now.values[coordinate]!, rateAt(start, coordinate)],
      ...targets.map(({ second, knot }) => {
        const posed: IAutoMovieResolvedPose.IBody = knot.pose.bodies.find((
          one,
        ) => one.body === now.body)!;
        return [posed.values[coordinate]!, posed.rates?.[coordinate] ?? rateAt(second, coordinate)] as const;
      }),
    ];
    return {
      address,
      location,
      statement: {
        type: "base",
        id: "",
        location,
        body: body.id,
        during: { type: "interval", from: at, to: at },
        pace: sharePace(pace, keys.find(({ use }) => use.coordinates.includes(coordinate))!.use, coordinate),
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

  // Where the body begins, nothing came before a key that states a rate.
  const isFirst: boolean = start === schedule.seconds[body.from];
  const rates: Float64Array = now.rates?.slice() ??
    new Float64Array(now.values.length);
  if (isFirst)
    for (const coordinate of props.coordinates) {
      const rate: number | null = rateAt(start, coordinate);
      if (rate !== null) rates[coordinate] = rate;
    }
  const laid = passes.layBase(
    `${unitOf(staging, props.statement)}/${nameSecond({ staging, schedule }, start)}/${props.coordinates.join()}${props.part}`,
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
    },
  );
  // The base was made here, so no place in it is one of the author.
  const here: readonly (string | number)[] = locateStatement(
    staging.staging.statements,
    address,
  );
  findingsOf(laid).forEach((finding) =>
    passes.tell({ ...finding, segments: here }),
  );
  return { success: true, value: laid.value[0]! };
}

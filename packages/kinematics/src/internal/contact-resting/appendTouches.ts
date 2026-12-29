import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { linkChain } from "../motion-measuring/linkChain";
import { addressKey } from "../staging-reading/addressKey";
import type { IFoundTouch } from "./IFoundTouch";
import type { ITouch } from "./ITouch";
import { prepareTouchMoments } from "./prepareTouchMoments";
import { touchName } from "./touchName";

/**
 * Write touches that were found behind the statements of a staging.
 *
 * Two that stick stay together where they first touch. So a relation joins them from then on, as if
 * the author had stated it. It stands behind all declared statements and its moments behind all
 * declared ones, so these keep their numbers. Its address is that of the statement which lets both
 * stick with one more step, so whatever is wrong with it is told there.
 *
 * A touch of solid bodies is a push at one second. Where its way would lead on into the other body, a
 * goal behind it keeps the point of the touch outside: the distance along the normal stays at least
 * 0 until the way leads apart. It ranks as the law of the touch does, and only joints give way to it.
 *
 * @param staging The staging without touches.
 * @returns The same staging when no touch lasts.
 */
export function appendTouches(
  staging: IAutoMovieResolvedStaging,
  found: readonly IFoundTouch[],
): IAppended {
  if (found.length === 0) return { staging, touches: [], seconds: [] };
  let keys: ReturnType<typeof prepareTouchMoments> | undefined;
  const numbers: ReadonlyMap<string, number> = new Map(
    staging.statements.flatMap(
      ({ statement, address }, number): (readonly [string, number])[] =>
        statement.type === "meeting" ? [[addressKey(address), number]] : [],
    ),
  );
  const statements: IAutoMovieResolvedStatement[] = [...staging.statements];
  const moments: IAutoMovieResolvedMoment[] = [...staging.moments];
  const seconds: number[] = [];
  const touches: ITouch[] = [];
  const counts: Map<number, number> = new Map();
  for (
    const { meeting: name, moment, second, until, outside: on, a, b } of
    found
  ) {
    const meeting: number = numbers.get(name) ?? -1;
    const read: IAutoMovieResolvedStatement | undefined = staging.statements[meeting];
    if (read?.statement.type !== "meeting") continue;
    const { law, during } = read.statement;
    // Two that part at once only leave the touch with other speeds.
    if (
      (law.type !== "stick" && on === undefined) ||
      (until !== null &&
      until - second <= staging.staging.tolerance.time)
    ) {
      touches.push({ meeting, relation: -1, second, a, b });
      continue;
    }
    const count: number = counts.get(meeting) ?? 0;
    counts.set(meeting, count + 1);
    const address: IAutoMovieStagingAddress = {
      ...read.address,
      path: [...read.address.path, touchName(count)],
    };
    const pin = (side: "begin" | "end", at: number): number => {
      seconds.push(at);
      return moments.push({ statement: address, side, second: at, between: null, shift: 0 }) -
        1;
    };
    const known: number = moment === null
      ? -1
      : (keys ??= prepareTouchMoments(staging)).indexOf(moment);
    const id: string = address.path.at(-1)!;
    const world = { type: "world" } as const;
    const laid = {
      address,
      location: read.location,
      from: known === -1 ? pin("begin", second) : known,
      to: until === null ? read.to : pin("end", until),
      cuts: read.cuts,
      bodies: new Int32Array(0),
      sets: [],
      statements: new Int32Array(0),
      moments: new Int32Array(0),
    };
    if (law.type === "solid") {
      // The normal leads from `a` to `b`, so `b` stays before the plane on `a` and `a` behind the one on `b`.
      const isOnA: boolean = on === "a";
      const yields: IAutoMovieResolvedFrameFixed | null = law.moves === "a"
        ? a
        : law.moves === "b"
          ? b
          : null;
      const by: IAutoMovieResolvedCoordinateUse | null = yields &&
        jointsOf(staging, yields);
      const outside: number = statements.push({
        ...laid,
        statement: {
          type: "goal", id, location: read.statement.location, when: during, roots: [],
          aim: {
            type: "measure", within: { least: 0 },
            measure: { type: "distance", from: world, to: world, along: { x: 0, y: isOnA ? 1 : -1, z: 0 } },
          },
          ...(by === null ? {} : { by: Array.from(by.coordinates, (
            number: number,
          ) => {
            const { id: body, rig } = staging.bodies[by.body]!;
            const { of, axis } = rig.coordinates[number]!;
            return { body, of, ...(axis === null ? {} : { axis }) };
          }) }),
        },
        frames: isOnA ? [a, b] : [b, a],
        coordinates: by === null ? [] : Array.from(by.coordinates, (
          number: number,
        ) => ({ ...by, coordinates: Int32Array.of(number) })),
        rank: read.rank ?? AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" }),
      }) - 1;
      touches.push({ meeting, relation: -1, outside, second, a, b });
      continue;
    }
    const relation: number = statements.push({
      ...laid,
      statement: { type: "relation", id, location: read.statement.location, during, a: world, b: world, meet: "frames", hold: {} },
      frames: [a, b],
      coordinates: [],
      rank: AutoMovieKinematicsStagingReading.defaultRank({ of: "relation" }),
    }) - 1;
    touches.push({ meeting, relation, second, a, b });
  }
  return {
    staging: statements.length === staging.statements.length
      ? staging
      : { ...staging, statements, moments },
    touches,
    seconds,
  };
}

/** The coordinates of every joint that moves a link of its body. */
function jointsOf(
  staging: IAutoMovieResolvedStaging,
  { body, link }: IAutoMovieResolvedFrameFixed,
): IAutoMovieResolvedCoordinateUse {
  const { rig } = staging.bodies[body]!;
  return {
    body,
    shares: null,
    coordinates: Int32Array.from(
      linkChain(rig, link).flatMap((one: number): readonly number[] => {
        const { first, count } = rig.links[one]!;
        return Array.from(
          { length: count },
          (_: unknown, index: number): number => first + index,
        );
      }),
    ),
  };
}

/** A staging with its touches. */
interface IAppended {
  /** The staging, with a relation for each two that stay together and a goal for each two that stay outside of each other. */
  readonly staging: IAutoMovieResolvedStaging;

  /** The touches in the numbers of the staging. */
  readonly touches: readonly ITouch[];

  /** The seconds of the moments that were added, in their order. */
  readonly seconds: readonly number[];
}

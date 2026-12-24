import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingCoupling,
  IAutoMovieStagingCouplingMember,
} from "@automovie/interface";

import { coordinateAllowance } from "../least-work/coordinateAllowance";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import type { IStatedTie } from "./IStatedTie";
import type { StatedTieMember } from "./StatedTieMember";

/**
 * Read a stated tie as a coupling of a rig over its own members.
 *
 * So the laws that a rig has for its couplings serve it as they are, whether its members are
 * coordinates of one body, of several, or directions between two frames.
 */
export function resolveTie(
  staging: IAutoMovieResolvedStaging,
  { statement, ...resolved }: IAutoMovieResolvedStatement & {
    readonly statement: AutoMovieResolvedNumbers<IAutoMovieStagingCoupling>;
  },
): IStatedTie {
  const { tie } = statement;
  const walk: StatementWalk = new StatementWalk({ ...resolved, statement });
  walk.window();
  const members: StatedTieMember[] = [];
  /** Take the next member that is named and give its number. */
  const member = (
    one: AutoMovieResolvedNumbers<IAutoMovieStagingCouplingMember>,
  ): number =>
    members.push(
      one.type === "coordinate"
        ? { type: "coordinate", use: walk.coordinate() }
        : {
            type: "direction",
            relation: walk.named(),
            direction: Reading.DIRECTION_NAMES.indexOf(one.direction),
          },
    ) - 1;

  const { oneWay } = tie;
  const binds: IAutoMovieResolvedRig.ITie = {
    ...(tie.while && {
      while: tie.while.map(({ coordinate, range }) => ({
        coordinate: member(coordinate),
        least: range.least,
        most: range.most,
      })),
    }),
    ...(tie.at && { engaged: true }),
    ...(oneWay && {
      oneWay: {
        sign: oneWay.toward === "greater" ? 1 : -1,
        pitch: oneWay.pitch ?? 0,
      },
    }),
  };
  const coupling: IAutoMovieResolvedRig.ISum | IAutoMovieResolvedRig.ITable =
    tie.type === "sum" ? readSum(tie) : readTable(tie);

  const { tolerance } = staging.staging;
  const measured = (
    read: typeof coordinateTolerance,
  ): Float64Array =>
    Float64Array.from(members, (one): number => {
      const own: number = one.type === "direction"
        ? 0
        : read(
            staging.bodies[one.use.body]!.rig,
            one.use.coordinates[0]!,
            tolerance,
          );
      return own > 0
        ? own
        : isLength(one)
          ? tolerance.distance
          : tolerance.angle;
    });
  const isLength = (one: StatedTieMember): boolean =>
    one.type === "direction"
      ? one.direction < 3
      : staging.bodies[one.use.body]!.rig.coordinates[one.use.coordinates[0]!]!
          .unit === "m";
  return {
    members,
    rig: {
      rig: {
        type: "rig",
        id: statement.id,
        location: { file: "", line: 1, column: 1 },
        links: [],
        joints: [],
      },
      digest: "",
      links: [],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [coupling],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: 0,
    },
    near: measured(coordinateTolerance),
    past: measured(coordinateAllowance),
    changes:
      coupling.while !== undefined ||
      coupling.engaged !== undefined ||
      coupling.oneWay !== undefined,
  };

  function readSum(
    { terms, range }: Extract<typeof tie, { readonly type: "sum" }>,
  ): IAutoMovieResolvedRig.ISum {
    const read = terms.map(({ coordinate, factor, table, times }) => ({
      // The fields are named in this order.
      coordinate: member(coordinate),
      times: times === undefined ? -1 : member(times),
      factor,
      table: table === undefined
        ? null
        : {
            rows: Float64Array.from(
              table.rows.flatMap(({ at, value }) => [at, value]),
            ),
            repeats: table.repeats === true,
          },
    }));
    return {
      type: "sum",
      coordinates: Int32Array.from(read, ({ coordinate }) => coordinate),
      factors: Float64Array.from(read, ({ factor }) => factor),
      ...(read.some(({ table }) => table !== null) && {
        tables: read.map(({ table }) => table),
      }),
      ...(read.some(({ times }) => times >= 0) && {
        times: Int32Array.from(read, ({ times }) => times),
      }),
      least: range.least,
      most: range.most,
      ...binds,
    };
  }

  function readTable(
    { leader, follower, rows, repeats }: Extract<typeof tie, { readonly type: "table" }>,
  ): IAutoMovieResolvedRig.ITable {
    return {
      type: "table",
      leader: member(leader),
      follower: member(follower),
      rows: Float64Array.from(
        rows.flatMap((row) => [row.leader, row.follower]),
      ),
      ...(repeats && { repeats }),
      ...binds,
    };
  }
}
